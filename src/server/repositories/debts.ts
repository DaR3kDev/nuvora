import { and, desc, eq, sql } from 'drizzle-orm';
import {
  type Debt,
  type DebtPayment,
  debtPaymentSchema,
  debtSchema,
} from '~/entities/debt/model/debt';
import { formatMoney } from '~/shared/lib/money';

import { getDb, type Tx } from '../db/client';
import { debtPayments, debts } from '../db/schema';
import { HttpError } from '../http/route';
import { parse, parseNewId, wasSaved } from '../http/validate';
import { checkOpenAccounts } from '../rules/open-accounts';

const notFound = () => new HttpError(404, 'Esa deuda ya no existe.');
const noPayment = () => new HttpError(404, 'Ese abono ya no existe.');

const owned = (userId: string, id: string) => and(eq(debts.id, id), eq(debts.userId, userId));
const ownedPayment = (userId: string, debtId: string, id: string) =>
  and(eq(debtPayments.id, id), eq(debtPayments.debtId, debtId), eq(debtPayments.userId, userId));

async function find(tx: Tx, userId: string, id: string) {
  const [debt] = await tx.select().from(debts).where(owned(userId, id));
  if (!debt) throw notFound();
  return debt;
}

async function checkAccount(
  tx: Tx,
  userId: string,
  accountId: string | null,
  kept: string | null = null,
) {
  if (accountId !== null) await checkOpenAccounts(tx, userId, [accountId], [kept]);
}

/** After writing: a debt cannot have more paid than what it was. */
async function checkPaid(tx: Tx, debtId: string) {
  const [{ amount, paid }] = await tx
    .select({
      amount: debts.amount,
      paid: sql<number>`COALESCE((SELECT SUM(p.amount) FROM debt_payments p WHERE p.debt_id = debts.id), 0)`,
    })
    .from(debts)
    .where(eq(debts.id, debtId));
  if (paid > amount) {
    throw new HttpError(
      409,
      `Los abonos sumarían ${formatMoney(paid)}, más que la deuda de ${formatMoney(amount)}.`,
    );
  }
}

export const debtRepository = {
  async list(userId: string): Promise<Debt[]> {
    const db = getDb();
    const [rows, payments] = await Promise.all([
      db
        .select()
        .from(debts)
        .where(eq(debts.userId, userId))
        .orderBy(desc(debts.date), desc(debts.createdAt)),
      db
        .select()
        .from(debtPayments)
        .where(eq(debtPayments.userId, userId))
        .orderBy(desc(debtPayments.date), desc(debtPayments.createdAt)),
    ]);
    const byDebt = new Map<string, DebtPayment[]>();
    for (const { id, debtId, amount, accountId, date } of payments) {
      byDebt.set(debtId, [...(byDebt.get(debtId) ?? []), { id, amount, accountId, date }]);
    }
    return rows.map(({ userId: _, createdAt: __, ...debt }) => {
      const own = byDebt.get(debt.id) ?? [];
      return { ...debt, payments: own, paid: own.reduce((sum, { amount }) => sum + amount, 0) };
    });
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(debtSchema, body);
    await getDb().transaction(async (tx) => {
      const [existing] = await tx.select().from(debts).where(eq(debts.id, id));
      if (wasSaved(existing, userId, input, notFound)) return;
      await checkAccount(tx, userId, input.accountId);
      await tx.insert(debts).values({ ...input, id, userId });
    });
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const input = parse(debtSchema, body);
    await getDb().transaction(async (tx) => {
      const current = await find(tx, userId, id);
      await checkAccount(tx, userId, input.accountId, current.accountId);
      await tx.update(debts).set(input).where(owned(userId, id));
      await checkPaid(tx, id);
    });
    return { id };
  },

  /** With its payments: the accounts go back to how they were without it. */
  async remove(userId: string, id: string) {
    await getDb().transaction(async (tx) => {
      await find(tx, userId, id);
      await tx.delete(debtPayments).where(eq(debtPayments.debtId, id));
      await tx.delete(debts).where(owned(userId, id));
    });
  },

  async addPayment(userId: string, debtId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(debtPaymentSchema, body);
    await getDb().transaction(async (tx) => {
      await find(tx, userId, debtId);
      const [existing] = await tx.select().from(debtPayments).where(eq(debtPayments.id, id));
      if (wasSaved(existing, userId, { ...input, debtId }, noPayment)) return;
      await checkAccount(tx, userId, input.accountId);
      await tx.insert(debtPayments).values({ ...input, id, debtId, userId });
      await checkPaid(tx, debtId);
    });
    return { id };
  },

  async updatePayment(userId: string, debtId: string, id: string, body: unknown) {
    const input = parse(debtPaymentSchema, body);
    await getDb().transaction(async (tx) => {
      const own = ownedPayment(userId, debtId, id);
      const [current] = await tx.select().from(debtPayments).where(own);
      if (!current) throw noPayment();
      await checkAccount(tx, userId, input.accountId, current.accountId);
      await tx.update(debtPayments).set(input).where(own);
      await checkPaid(tx, debtId);
    });
    return { id };
  },

  async removePayment(userId: string, debtId: string, id: string) {
    const deleted = await getDb()
      .delete(debtPayments)
      .where(ownedPayment(userId, debtId, id))
      .returning({ id: debtPayments.id });
    if (deleted.length === 0) throw noPayment();
  },
};
