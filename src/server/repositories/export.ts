import { eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

import { getDb } from '../db/client';
import {
  accounts,
  categories,
  pocketMovements,
  pockets,
  transactions,
  transfers,
} from '../db/schema';

const headers = [
  'Fecha',
  'Tipo',
  'Valor',
  'Cuenta',
  'Cuenta de destino',
  'Categoría',
  'Cajita',
  'Cajita de destino',
  'Nota',
];

type Row = {
  date: string;
  type: string;
  amount: number;
  account?: string;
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

function toCell(value: string | number | null | undefined) {
  if (typeof value === 'number') return String(value);
  const text = value ?? '';
  // Spreadsheets would run a text that starts like a formula.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[";\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** Everything the user recorded, from the newest, as a file that Excel opens in Spanish. */
export async function exportMovements(userId: string) {
  const db = getDb();
  const [fromAccount, toAccount] = [alias(accounts, 'from_account'), alias(accounts, 'to_account')];
  const [fromPocket, toPocket] = [alias(pockets, 'from_pocket'), alias(pockets, 'to_pocket')];
  const [own, moved, pocketed] = await Promise.all([
    db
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
      .where(eq(transactions.userId, userId)),
    db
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
      .where(eq(transfers.userId, userId)),
    db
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
      .where(eq(pocketMovements.userId, userId)),
  ]);
  const rows: Row[] = [
    ...own.map((row) => ({ ...row, type: transactionTypes[row.type] })),
    ...moved.map((row) => ({ ...row, type: 'Transferencia' })),
    ...pocketed.map(({ from, to, ...row }) => ({
      ...row,
      type: pocketTypes[row.type],
      pocket: from ?? to,
      toPocket: from && to,
    })),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const lines = rows.map((row) => [
    row.date,
    row.type,
    row.amount,
    row.account,
    row.toAccount,
    row.category,
    row.pocket,
    row.toPocket,
    row.note,
  ]);
  // The mark at the start tells Excel that the accents are UTF-8.
  const csv = `\uFEFF${[headers, ...lines].map((line) => line.map(toCell).join(';')).join('\r\n')}\r\n`;
  return { count: rows.length, csv };
}
