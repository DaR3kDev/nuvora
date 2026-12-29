import { and, eq, gt, gte, inArray, notExists, or } from 'drizzle-orm';
import { type Account, accountSchema, accountStatusSchema } from '~/entities/account/model/account';
import { type CardStatus, cardStatus } from '~/entities/account/model/card';
import { formatMoney } from '~/shared/lib/money';

import { byName } from '../db/by-name';
import { type Db, getDb, type Tx } from '../db/client';
import {
  accounts,
  debtPayments,
  debts,
  pockets,
  recurring,
  transactions,
  transfers,
} from '../db/schema';
import { HttpError } from '../http/route';
import { checkSameRecord, parse, parseNewId } from '../http/validate';
import { accountBalance, accountReserved } from '../rules/balances';
import { bogotaToday } from '../rules/today';

const notFound = () => new HttpError(404, 'Esa cuenta ya no existe.');

const owned = (userId: string, id: string) => and(eq(accounts.id, id), eq(accounts.userId, userId));

const select = (db: Db | Tx) =>
  db
    .select({
      id: accounts.id,
      name: accounts.name,
      type: accounts.type,
      initialBalance: accounts.initialBalance,
      archived: accounts.archived,
      creditLimit: accounts.creditLimit,
      cutoffDay: accounts.cutoffDay,
      paymentDay: accounts.paymentDay,
      balance: accountBalance,
      reserved: accountReserved,
    })
    .from(accounts);

export const accountRepository = {
  list(userId: string): Promise<Account[]> {
    return select(getDb()).where(eq(accounts.userId, userId)).orderBy(byName(accounts.name));
  },

  async get(userId: string, id: string): Promise<Account> {
    const [account] = await select(getDb()).where(owned(userId, id));
    if (!account) throw notFound();
    return account;
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(accountSchema, body);
    await getDb()
      .insert(accounts)
      .values({ ...input, id, userId })
      .onConflictDoNothing();
    checkSameRecord(await this.get(userId, id), input);
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const input = parse(accountSchema, body);
    await getDb().transaction(async (tx) => {
      const [pocket] = await tx
        .select({ id: pockets.id })
        .from(pockets)
        .where(and(eq(pockets.accountId, id), eq(pockets.userId, userId)))
        .limit(1);
      if (pocket && input.type === 'card') {
        throw new HttpError(409, 'Una cuenta con cajitas no puede ser tarjeta de crédito.');
      }
      const updated = await tx
        .update(accounts)
        .set(input)
        .where(owned(userId, id))
        .returning({ id: accounts.id });
      if (updated.length === 0) throw notFound();
    });
    return { id };
  },

  /** An archived account must have nothing pending: nobody would see it. */
  async setArchived(userId: string, id: string, body: unknown) {
    const { archived } = parse(accountStatusSchema, body);
    await getDb().transaction(async (tx) => {
      const [account] = await select(tx).where(owned(userId, id));
      if (!account) throw notFound();
      if (archived) {
        if (account.balance !== 0) {
          throw new HttpError(
            409,
            `Para archivarla debe quedar en ${formatMoney(0)}. Pasa el saldo a otra cuenta.`,
          );
        }
        const [pocket] = await tx
          .select({ id: pockets.id })
          .from(pockets)
          .where(and(eq(pockets.accountId, id), inArray(pockets.status, ['active', 'paused'])))
          .limit(1);
        const [rule] = await tx
          .select({ id: recurring.id })
          .from(recurring)
          .where(and(eq(recurring.accountId, id), eq(recurring.active, true)))
          .limit(1);
        if (pocket) throw new HttpError(409, 'Primero archiva o completa sus cajitas.');
        if (rule) throw new HttpError(409, 'Primero pausa los movimientos que se repiten en ella.');
      }
      await tx.update(accounts).set({ archived }).where(owned(userId, id));
    });
    return { id };
  },

  /** What to pay of a credit card, and when. */
  async cardStatus(userId: string, id: string): Promise<{ status: CardStatus | null }> {
    const { type, balance, cutoffDay, paymentDay } = await this.get(userId, id);
    if (type !== 'card' || cutoffDay === null || paymentDay === null) return { status: null };
    const purchases = await getDb()
      .select({
        date: transactions.date,
        amount: transactions.amount,
        installments: transactions.installments,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.accountId, id),
          eq(transactions.type, 'expense'),
          // The last cutoff was a month ago at most. Older ones, in one payment, are all billed.
          or(gt(transactions.installments, 1), gte(transactions.date, bogotaToday(-62))),
        ),
      );
    return { status: cardStatus({ cutoffDay, paymentDay, balance }, purchases, bogotaToday()) };
  },

  async remove(userId: string, id: string) {
    const db = getDb();
    const deleted = await db
      .delete(accounts)
      .where(
        and(
          owned(userId, id),
          notExists(db.select().from(transactions).where(eq(transactions.accountId, id))),
          notExists(db.select().from(pockets).where(eq(pockets.accountId, id))),
          notExists(db.select().from(debts).where(eq(debts.accountId, id))),
          notExists(db.select().from(debtPayments).where(eq(debtPayments.accountId, id))),
          notExists(db.select().from(recurring).where(eq(recurring.accountId, id))),
          notExists(
            db
              .select()
              .from(transfers)
              .where(or(eq(transfers.fromAccountId, id), eq(transfers.toAccountId, id))),
          ),
        ),
      )
      .returning({ id: accounts.id });
    if (deleted.length === 0) {
      await this.get(userId, id);
      throw new HttpError(
        409,
        'No se puede eliminar: la cuenta tiene movimientos, cajitas, deudas o movimientos que se repiten. Puedes archivarla.',
      );
    }
  },
};
