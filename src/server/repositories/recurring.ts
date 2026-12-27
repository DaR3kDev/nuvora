import { and, asc, eq, lte } from 'drizzle-orm';
import type { CategoryIcon } from '~/entities/category/model/category';
import { nextDate } from '~/entities/recurring/model/next-date';
import { type Recurring, recurringSchema } from '~/entities/recurring/model/recurring';

import { type Db, getDb, type Tx } from '../db/client';
import { accounts, categories, recurring, transactions } from '../db/schema';
import { HttpError } from '../http/route';
import { checkSameRecord, parse, parseNewId } from '../http/validate';
import { distributeIncome } from './income-distribution';
import { bogotaToday } from './today';
import { checkReferences } from './transactions';

const notFound = () => new HttpError(404, 'Ese movimiento ya no existe.');

const owned = (userId: string, id: string) =>
  and(eq(recurring.id, id), eq(recurring.userId, userId));

const select = () =>
  getDb()
    .select({
      id: recurring.id,
      type: recurring.type,
      amount: recurring.amount,
      accountId: recurring.accountId,
      categoryId: recurring.categoryId,
      note: recurring.note,
      date: recurring.nextDate,
      frequency: recurring.frequency,
      startDate: recurring.startDate,
      active: recurring.active,
      accountName: accounts.name,
      categoryName: categories.name,
      categoryIcon: categories.icon,
    })
    .from(recurring)
    .innerJoin(accounts, eq(accounts.id, recurring.accountId))
    .innerJoin(categories, eq(categories.id, recurring.categoryId));

const toRecurring = (row: Awaited<ReturnType<typeof select>>[number]): Recurring => ({
  ...row,
  categoryIcon: row.categoryIcon as CategoryIcon,
});

const findDue = (db: Db | Tx, userId: string, today: string) =>
  db
    .select()
    .from(recurring)
    .where(
      and(eq(recurring.userId, userId), eq(recurring.active, true), lte(recurring.nextDate, today)),
    )
    .orderBy(asc(recurring.nextDate), asc(recurring.id));

/** A date in the past would fill months that the user may have recorded by hand. */
function checkFuture(date: string) {
  // The phone can be some hours behind Colombia.
  if (date < bogotaToday(-1)) throw new HttpError(400, 'Elige una fecha desde hoy en adelante.');
}

export const recurringRepository = {
  async list(userId: string) {
    const rows = await select()
      .where(eq(recurring.userId, userId))
      .orderBy(asc(recurring.nextDate), asc(recurring.id));
    return rows.map(toRecurring);
  },

  async get(userId: string, id: string) {
    const [row] = await select().where(owned(userId, id));
    if (!row) throw notFound();
    return toRecurring(row);
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const { date, ...input } = parse(recurringSchema, body);
    await getDb().transaction(async (tx) => {
      const [existing] = await tx.select().from(recurring).where(eq(recurring.id, id));
      if (existing) {
        if (existing.userId !== userId) throw notFound();
        // Its date may have moved on already.
        checkSameRecord(existing, input);
        return;
      }
      checkFuture(date);
      await checkReferences(tx, userId, { ...input, date });
      await tx.insert(recurring).values({ ...input, id, userId, startDate: date, nextDate: date });
    });
    await this.run(userId);
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const { date, ...input } = parse(recurringSchema, body);
    await getDb().transaction(async (tx) => {
      const [current] = await tx.select().from(recurring).where(owned(userId, id));
      if (!current) throw notFound();
      await checkReferences(tx, userId, { ...input, date });
      const dates = { startDate: current.startDate, nextDate: current.nextDate };
      if (date !== current.nextDate) {
        checkFuture(date);
        dates.startDate = date;
        dates.nextDate = date;
      } else if (input.frequency !== current.frequency) {
        dates.startDate = date;
      }
      // What was due while it was paused is not recorded.
      if (!current.active && dates.nextDate < bogotaToday()) {
        dates.nextDate = nextDate(dates.startDate, input.frequency, bogotaToday(-1));
      }
      await tx
        .update(recurring)
        .set({ ...input, ...dates })
        .where(owned(userId, id));
    });
    await this.run(userId);
    return { id };
  },

  /** What it already recorded stays. */
  async remove(userId: string, id: string) {
    const deleted = await getDb()
      .delete(recurring)
      .where(owned(userId, id))
      .returning({ id: recurring.id });
    if (deleted.length === 0) throw notFound();
  },

  /**
   * Records what is due. Safe to call at any time: the id of each movement comes from its rule and
   * date, and the rule moves on in the same transaction, so one the user deletes does not come back.
   */
  async run(userId: string) {
    const today = bogotaToday();
    if ((await findDue(getDb(), userId, today)).length === 0) return { made: 0 };

    const made = await getDb().transaction(async (tx) => {
      const rows: (typeof transactions.$inferInsert & { userId: string })[] = [];
      for (const rule of await findDue(tx, userId, today)) {
        let date = rule.nextDate;
        for (; date <= today; date = nextDate(rule.startDate, rule.frequency, date)) {
          rows.push({
            id: `${rule.id}_${date}`,
            userId,
            type: rule.type,
            amount: rule.amount,
            accountId: rule.accountId,
            categoryId: rule.categoryId,
            note: rule.note,
            date,
          });
        }
        await tx.update(recurring).set({ nextDate: date }).where(eq(recurring.id, rule.id));
      }
      if (rows.length === 0) return 0;
      const inserted = await tx
        .insert(transactions)
        .values(rows)
        .onConflictDoNothing()
        .returning({ id: transactions.id });
      const added = new Set(inserted.map(({ id }) => id));
      for (const { id, type, accountId, amount } of rows) {
        if (type === 'income' && added.has(id)) {
          await distributeIncome(tx, userId, { id, accountId, amount });
        }
      }
      return inserted.length;
    });
    return { made };
  },
};
