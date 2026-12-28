import { and, eq, sql } from 'drizzle-orm';

import type { Db, Tx } from '../db/client';
import { accounts, pockets } from '../db/schema';

// Every balance is computed from its movements. Nothing stores one, so none can go out of date.
// Outer tables are written by name because Drizzle drops the table from columns inside `sql`.

/** Use in a query that selects from `accounts`. */
export const accountBalance = sql<number>`accounts.initial_balance + COALESCE((
  SELECT SUM(CASE t.type WHEN 'income' THEN t.amount ELSE -t.amount END)
  FROM transactions t WHERE t.account_id = accounts.id
), 0) + COALESCE((
  SELECT SUM(CASE WHEN f.to_account_id = accounts.id THEN f.amount ELSE -f.amount END)
  FROM transfers f WHERE f.to_account_id = accounts.id OR f.from_account_id = accounts.id
), 0) + COALESCE((
  SELECT SUM(CASE d.kind WHEN 'owe' THEN d.amount ELSE -d.amount END)
  FROM debts d WHERE d.account_id = accounts.id
), 0) + COALESCE((
  SELECT SUM(CASE d.kind WHEN 'owe' THEN -p.amount ELSE p.amount END)
  FROM debt_payments p JOIN debts d ON d.id = p.debt_id WHERE p.account_id = accounts.id
), 0)`;

/** Money of the account that its pockets hold. Use in a query that selects from `accounts`. */
export const accountReserved = sql<number>`COALESCE((
  SELECT SUM(CASE WHEN m.to_pocket_id = p.id THEN m.amount ELSE -m.amount END)
  FROM pockets p JOIN pocket_movements m ON m.to_pocket_id = p.id OR m.from_pocket_id = p.id
  WHERE p.account_id = accounts.id
), 0)`;

/** Use in a query that selects from `pockets`. */
export const pocketBalance = sql<number>`COALESCE((
  SELECT SUM(CASE WHEN m.to_pocket_id = pockets.id THEN m.amount ELSE -m.amount END)
  FROM pocket_movements m WHERE m.to_pocket_id = pockets.id OR m.from_pocket_id = pockets.id
), 0)`;

/** Money of the account that no pocket holds. Negative when expenses ate into the pockets. */
export async function getAvailable(db: Db | Tx, userId: string, accountId: string) {
  const [row] = await db
    .select({ balance: accountBalance, reserved: accountReserved })
    .from(accounts)
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)));
  return row ? row.balance - row.reserved : 0;
}

/** The same for every account of the user, by its id. */
export async function getAllAvailable(db: Db | Tx, userId: string) {
  const rows = await db
    .select({ id: accounts.id, balance: accountBalance, reserved: accountReserved })
    .from(accounts)
    .where(eq(accounts.userId, userId));
  return new Map(rows.map(({ id, balance, reserved }) => [id, balance - reserved]));
}

export async function getPocketBalance(db: Db | Tx, pocketId: string) {
  const [row] = await db
    .select({ balance: pocketBalance })
    .from(pockets)
    .where(eq(pockets.id, pocketId));
  return row?.balance ?? 0;
}
