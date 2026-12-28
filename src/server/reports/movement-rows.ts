import { eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { newestFirst } from '~/shared/lib/lists';

import { getDb } from '../db/client';
import {
  accounts,
  categories,
  debtPayments,
  debts,
  pocketMovements,
  pockets,
  transactions,
  transfers,
} from '../db/schema';

export type Row = {
  date: string;
  type: string;
  amount: number;
  account?: string | null;
  toAccount?: string;
  category?: string;
  pocket?: string | null;
  toPocket?: string | null;
  note: string;
};

const transactionTypes = { income: 'Ingreso', expense: 'Gasto' };
const pocketTypes = {
  deposit: 'Aporte a cajita',
  withdrawal: 'Retiro de cajita',
  transfer: 'Traslado entre cajitas',
};

const debtTypes = { owe: 'Préstamo recibido', lent: 'Préstamo entregado' };
const paymentTypes = { owe: 'Abono pagado', lent: 'Abono recibido' };

/** Incomes and expenses. */
async function ownMovements(userId: string): Promise<Row[]> {
  const rows = await getDb()
    .select({
      date: transactions.date,
      type: transactions.type,
      amount: transactions.amount,
      account: accounts.name,
      category: categories.name,
      note: transactions.note,
    })
    .from(transactions)
    .innerJoin(accounts, eq(accounts.id, transactions.accountId))
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(eq(transactions.userId, userId));
  return rows.map((row) => ({ ...row, type: transactionTypes[row.type] }));
}

/** Between accounts. */
async function transfersMade(userId: string): Promise<Row[]> {
  const [fromAccount, toAccount] = [alias(accounts, 'from_account'), alias(accounts, 'to_account')];
  const rows = await getDb()
    .select({
      date: transfers.date,
      amount: transfers.amount,
      account: fromAccount.name,
      toAccount: toAccount.name,
      note: transfers.note,
    })
    .from(transfers)
    .innerJoin(fromAccount, eq(fromAccount.id, transfers.fromAccountId))
    .innerJoin(toAccount, eq(toAccount.id, transfers.toAccountId))
    .where(eq(transfers.userId, userId));
  return rows.map((row) => ({ ...row, type: 'Transferencia' }));
}

/** In and out of the pockets. */
async function pocketsMoved(userId: string): Promise<Row[]> {
  const [fromPocket, toPocket] = [alias(pockets, 'from_pocket'), alias(pockets, 'to_pocket')];
  const rows = await getDb()
    .select({
      date: pocketMovements.date,
      type: pocketMovements.type,
      amount: pocketMovements.amount,
      from: fromPocket.name,
      to: toPocket.name,
      note: pocketMovements.note,
    })
    .from(pocketMovements)
    .leftJoin(fromPocket, eq(fromPocket.id, pocketMovements.fromPocketId))
    .leftJoin(toPocket, eq(toPocket.id, pocketMovements.toPocketId))
    .where(eq(pocketMovements.userId, userId));
  return rows.map(({ from, to, ...row }) => ({
    ...row,
    type: pocketTypes[row.type],
    pocket: from ?? to,
    toPocket: from && to,
  }));
}

/** Money borrowed and lent. */
async function debtsTaken(userId: string): Promise<Row[]> {
  const rows = await getDb()
    .select({
      date: debts.date,
      kind: debts.kind,
      amount: debts.amount,
      account: accounts.name,
      person: debts.person,
      note: debts.note,
    })
    .from(debts)
    .leftJoin(accounts, eq(accounts.id, debts.accountId))
    .where(eq(debts.userId, userId));
  return rows.map(({ kind, person, note, ...row }) => ({
    ...row,
    type: debtTypes[kind],
    note: note ? `${person}, ${note}` : person,
  }));
}

/** What was paid of each debt. */
async function debtsPaid(userId: string): Promise<Row[]> {
  const rows = await getDb()
    .select({
      date: debtPayments.date,
      kind: debts.kind,
      amount: debtPayments.amount,
      account: accounts.name,
      person: debts.person,
    })
    .from(debtPayments)
    .innerJoin(debts, eq(debts.id, debtPayments.debtId))
    .leftJoin(accounts, eq(accounts.id, debtPayments.accountId))
    .where(eq(debtPayments.userId, userId));
  return rows.map(({ kind, person, ...row }) => ({
    ...row,
    type: paymentTypes[kind],
    note: person,
  }));
}

/** Everything the user recorded, from the newest. */
export async function movementRows(userId: string) {
  const kinds = [ownMovements, transfersMade, pocketsMoved, debtsTaken, debtsPaid];
  const rows = await Promise.all(kinds.map((read) => read(userId)));
  return rows.flat().sort(newestFirst);
}
