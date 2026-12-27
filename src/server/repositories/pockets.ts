import { and, asc, desc, eq, inArray, isNotNull, ne, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { type PocketMovement, pocketMovementSchema } from '~/entities/pocket/model/movement';
import { type Pocket, pocketSchema, pocketStatusSchema } from '~/entities/pocket/model/pocket';
import { shiftMonth } from '~/shared/lib/date';
import { formatMoney } from '~/shared/lib/money';
import { formatPercent, sumPercents } from '~/shared/lib/percent';

import { type Db, getDb, type Tx } from '../db/client';
import { accounts, pocketMovements, pockets, salaryParts } from '../db/schema';
import { HttpError } from '../http/route';
import { checkSameRecord, parse, parseNewId } from '../http/validate';
import { getAllAvailable, getAvailable, getPocketBalance, pocketBalance } from './balances';
import { bogotaToday } from './today';

const notFound = () => new HttpError(404, 'Esa cajita ya no existe.');

const owned = (userId: string, id: string) => and(eq(pockets.id, id), eq(pockets.userId, userId));

const select = (db: Db | Tx) =>
  db
    .select({
      id: pockets.id,
      name: pockets.name,
      description: pockets.description,
      accountId: pockets.accountId,
      accountName: accounts.name,
      goalAmount: pockets.goalAmount,
      deadline: pockets.deadline,
      status: pockets.status,
      autoAmount: pockets.autoAmount,
      autoDay: pockets.autoDay,
      incomePercent: pockets.incomePercent,
      balance: pocketBalance,
    })
    .from(pockets)
    .innerJoin(accounts, eq(accounts.id, pockets.accountId));

async function find(tx: Tx, userId: string, id: string) {
  const [pocket] = await tx.select().from(pockets).where(owned(userId, id));
  if (!pocket) throw notFound();
  return pocket;
}

/** Id of a monthly contribution. Each pocket makes one a month at most. */
const scheduleId = (pocketId: string, month: string) => `schedule:${pocketId}:${month}`;

/** The pockets with contributions to make up to `today`, and the months of each one. */
async function findDue(db: Db | Tx, userId: string, today: string) {
  const scheduled = await db
    .select({
      id: pockets.id,
      accountId: pockets.accountId,
      goalAmount: pockets.goalAmount,
      autoAmount: pockets.autoAmount,
      autoDay: pockets.autoDay,
      autoSince: pockets.autoSince,
      balance: pocketBalance,
    })
    .from(pockets)
    .where(
      and(eq(pockets.userId, userId), eq(pockets.status, 'active'), isNotNull(pockets.autoAmount)),
    )
    .orderBy(asc(pockets.createdAt), asc(pockets.id));

  const due = scheduled.flatMap(({ autoAmount, autoDay, autoSince, ...pocket }) => {
    if (!autoAmount || !autoDay || !autoSince) return [];
    const months: string[] = [];
    for (let m = autoSince.slice(0, 7); m <= today.slice(0, 7); m = shiftMonth(m, 1)) {
      const day = `${m}-${String(autoDay).padStart(2, '0')}`;
      if (day >= autoSince && day <= today) months.push(m);
    }
    return [{ ...pocket, autoAmount, months }];
  });
  const ids = due.flatMap(({ id, months }) => months.map((month) => scheduleId(id, month)));
  if (ids.length === 0) return [];

  const made = await db
    .select({ id: pocketMovements.id })
    .from(pocketMovements)
    .where(inArray(pocketMovements.id, ids));
  const done = new Set(made.map(({ id }) => id));
  return due
    .map(({ months, ...pocket }) => ({
      ...pocket,
      months: months.filter((month) => !done.has(scheduleId(pocket.id, month))),
    }))
    .filter(({ months }) => months.length > 0);
}

/** The pockets of an account that receive money cannot ask for more than the whole income. */
async function checkPercent(
  tx: Tx,
  pocket: { id: string; accountId: string; incomePercent: number },
) {
  const others = await tx
    .select({ percent: pockets.incomePercent })
    .from(pockets)
    .where(
      and(
        eq(pockets.accountId, pocket.accountId),
        ne(pockets.id, pocket.id),
        inArray(pockets.status, ['active', 'paused']),
      ),
    );
  const taken = sumPercents(others.map(({ percent }) => percent));
  const free = sumPercents([100, -taken]);
  if (pocket.incomePercent > free) {
    throw new HttpError(
      409,
      `Las otras cajitas de esta cuenta ya reparten el ${formatPercent(taken)} % de los ingresos. Queda ${formatPercent(free)} %.`,
    );
  }
}

export const pocketRepository = {
  list(userId: string): Promise<Pocket[]> {
    return select(getDb())
      .where(eq(pockets.userId, userId))
      .orderBy(sql`${pockets.name} COLLATE NOCASE`);
  },

  async get(userId: string, id: string): Promise<Pocket> {
    const [pocket] = await select(getDb()).where(owned(userId, id));
    if (!pocket) throw notFound();
    return pocket;
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(pocketSchema, body);
    await getDb().transaction(async (tx) => {
      const [existing] = await tx.select().from(pockets).where(eq(pockets.id, id));
      if (existing) {
        if (existing.userId !== userId) throw notFound();
        checkSameRecord(existing, input);
        return;
      }
      const [account] = await tx
        .select({ type: accounts.type })
        .from(accounts)
        .where(and(eq(accounts.id, input.accountId), eq(accounts.userId, userId)));
      if (!account) throw new HttpError(400, 'Elige una cuenta.');
      if (account.type === 'card') {
        throw new HttpError(400, 'Una tarjeta de crédito no puede tener cajitas.');
      }
      await checkPercent(tx, { ...input, id });
      await tx
        .insert(pockets)
        .values({ ...input, id, userId, autoSince: input.autoAmount ? bogotaToday() : null });
    });
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const { accountId, ...input } = parse(pocketSchema, body);
    await getDb().transaction(async (tx) => {
      const current = await find(tx, userId, id);
      if (accountId !== current.accountId) {
        throw new HttpError(409, 'No se puede cambiar la cuenta de una cajita.');
      }
      if (current.status === 'active' || current.status === 'paused') {
        await checkPercent(tx, { id, accountId, incomePercent: input.incomePercent });
      }
      const sameSchedule =
        current.autoAmount === input.autoAmount && current.autoDay === input.autoDay;
      const autoSince = input.autoAmount ? bogotaToday() : null;
      await tx
        .update(pockets)
        .set({ ...input, autoSince: sameSchedule ? current.autoSince : autoSince })
        .where(owned(userId, id));
    });
    return { id };
  },

  async setStatus(userId: string, id: string, body: unknown) {
    const { status } = parse(pocketStatusSchema, body);
    await getDb().transaction(async (tx) => {
      const current = await find(tx, userId, id);
      if (current.status === status) return;
      if (status === 'archived' && (await getPocketBalance(tx, id)) !== 0) {
        throw new HttpError(409, 'Retira o traslada el dinero antes de archivar la cajita.');
      }
      if (status === 'active' || status === 'paused') await checkPercent(tx, current);
      // Months spent paused, completed or archived are not charged when it becomes active again.
      const autoSince =
        status === 'active' && current.autoAmount ? bogotaToday() : current.autoSince;
      await tx.update(pockets).set({ status, autoSince }).where(owned(userId, id));
    });
    return { id };
  },

  /** One that has held money keeps its history: it can only be archived. */
  async remove(userId: string, id: string) {
    await getDb().transaction(async (tx) => {
      await find(tx, userId, id);
      const [movement] = await tx
        .select({ id: pocketMovements.id })
        .from(pocketMovements)
        .where(or(eq(pocketMovements.fromPocketId, id), eq(pocketMovements.toPocketId, id)))
        .limit(1);
      if (movement) {
        throw new HttpError(409, 'No se puede eliminar: la cajita tiene historial. Archívala.');
      }
      await tx.update(salaryParts).set({ pocketId: null }).where(eq(salaryParts.pocketId, id));
      await tx.delete(pockets).where(owned(userId, id));
    });
  },

  async listMovements(userId: string, pocketId: string): Promise<PocketMovement[]> {
    await this.get(userId, pocketId);
    const from = alias(pockets, 'from_pocket');
    const to = alias(pockets, 'to_pocket');
    return getDb()
      .select({
        id: pocketMovements.id,
        type: pocketMovements.type,
        origin: pocketMovements.origin,
        amount: pocketMovements.amount,
        fromPocketId: pocketMovements.fromPocketId,
        toPocketId: pocketMovements.toPocketId,
        fromName: from.name,
        toName: to.name,
        note: pocketMovements.note,
        date: pocketMovements.date,
      })
      .from(pocketMovements)
      .leftJoin(from, eq(from.id, pocketMovements.fromPocketId))
      .leftJoin(to, eq(to.id, pocketMovements.toPocketId))
      .where(
        and(
          eq(pocketMovements.userId, userId),
          or(eq(pocketMovements.fromPocketId, pocketId), eq(pocketMovements.toPocketId, pocketId)),
        ),
      )
      .orderBy(desc(pocketMovements.date), desc(pocketMovements.createdAt));
  },

  /** Contributes, withdraws or transfers. The checks and the write share one transaction. */
  async move(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(pocketMovementSchema, body);
    await getDb().transaction(async (tx) => {
      const [existing] = await tx.select().from(pocketMovements).where(eq(pocketMovements.id, id));
      if (existing) {
        if (existing.userId !== userId) throw notFound();
        checkSameRecord(existing, input);
        return;
      }

      const from = 'fromPocketId' in input ? await find(tx, userId, input.fromPocketId) : null;
      const to = 'toPocketId' in input ? await find(tx, userId, input.toPocketId) : null;
      if (to && to.status !== 'active' && to.status !== 'paused') {
        throw new HttpError(409, `Reactiva «${to.name}» para agregarle dinero.`);
      }
      if (from) {
        const balance = await getPocketBalance(tx, from.id);
        if (input.amount > balance) {
          throw new HttpError(409, `«${from.name}» solo tiene ${formatMoney(balance)}.`);
        }
      }
      if (from && to) {
        if (from.id === to.id) throw new HttpError(400, 'Elige dos cajitas distintas.');
        if (from.accountId !== to.accountId) {
          throw new HttpError(409, 'Solo puedes trasladar entre cajitas de la misma cuenta.');
        }
      } else if (to) {
        const available = await getAvailable(tx, userId, to.accountId);
        if (input.amount > available) {
          throw new HttpError(
            409,
            `La cuenta solo tiene ${formatMoney(Math.max(available, 0))} disponibles.`,
          );
        }
      }
      await tx
        .insert(pocketMovements)
        .values({ ...input, id, userId, origin: 'manual', date: bogotaToday() });
    });
    return { id };
  },

  /**
   * Makes the monthly contributions that are due. Safe to call at any time: the id of each one comes
   * from its pocket and month. One that the account cannot cover is tried again on the next call.
   */
  async runSchedule(userId: string) {
    const today = bogotaToday();
    // Runs every time the app opens. Most of them there is nothing to do, nor to lock.
    if ((await findDue(getDb(), userId, today)).length === 0) return { made: 0 };

    const made = await getDb().transaction(async (tx) => {
      // Read again: another phone could have made them in between.
      const due = await findDue(tx, userId, today);
      const available = await getAllAvailable(tx, userId);
      const deposits: (typeof pocketMovements.$inferInsert)[] = [];
      const complete: string[] = [];
      for (const { id, accountId, goalAmount, autoAmount, balance, months } of due) {
        let saved = balance;
        for (const month of months) {
          const missing = goalAmount === null ? autoAmount : goalAmount - saved;
          if (missing <= 0) {
            complete.push(id);
            break;
          }
          const amount = Math.min(autoAmount, missing);
          const free = available.get(accountId) ?? 0;
          if (amount > free) continue;
          deposits.push({
            id: scheduleId(id, month),
            userId,
            type: 'deposit',
            origin: 'schedule',
            amount,
            toPocketId: id,
            date: today,
          });
          saved += amount;
          available.set(accountId, free - amount);
        }
      }
      if (complete.length > 0) {
        // With the goal met there is nothing to owe. Otherwise, taking the money out later would
        // set it aside again for every month that went by.
        await tx
          .update(pockets)
          .set({ autoSince: bogotaToday(1) })
          .where(and(eq(pockets.userId, userId), inArray(pockets.id, complete)));
      }
      if (deposits.length > 0) await tx.insert(pocketMovements).values(deposits);
      return deposits.length;
    });
    return { made };
  },
};
