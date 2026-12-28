import { and, eq, inArray } from 'drizzle-orm';
import {
  type ImportedRow,
  importSchema,
  undoSchema,
} from '~/entities/transaction/model/transaction';

import { getDb } from '../db/client';
import { accounts, categories, transactions } from '../db/schema';
import { HttpError } from '../http/route';
import { parse } from '../http/validate';

/** The same row always gets the same id: importing a file again does not repeat its movements. */
async function toId(userId: string, row: ImportedRow) {
  const { accountId, type, amount, date, note, copy } = row;
  const text = JSON.stringify([userId, accountId, type, amount, date, note, copy]);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0'));
  return `import_${hex.join('')}`;
}

export const importRepository = {
  /**
   * Adds movements that already happened. Incomes are not shared out among the pockets: that money
   * was spent or saved long ago.
   */
  async add(userId: string, body: unknown) {
    const { rows } = parse(importSchema, body);
    const db = getDb();
    const [ownAccounts, ownCategories] = await Promise.all([
      db
        .select({ id: accounts.id })
        .from(accounts)
        .where(and(eq(accounts.userId, userId), eq(accounts.archived, false))),
      db
        .select({ id: categories.id, type: categories.type })
        .from(categories)
        .where(eq(categories.userId, userId)),
    ]);
    const known = new Set(ownAccounts.map(({ id }) => id));
    const types = new Map(ownCategories.map(({ id, type }) => [id, type]));
    if (rows.some((row) => !known.has(row.accountId) || types.get(row.categoryId) !== row.type)) {
      throw new HttpError(400, 'Una cuenta o categoría ya no está disponible. Vuelve a elegirlas.');
    }
    const values = await Promise.all(
      rows.map(async ({ copy, ...row }) => ({
        ...row,
        id: await toId(userId, { ...row, copy }),
        userId,
      })),
    );
    const added = await db
      .insert(transactions)
      .values(values)
      .onConflictDoNothing()
      .returning({ id: transactions.id });
    return { ids: added.map(({ id }) => id) };
  },

  async undo(userId: string, body: unknown) {
    const { ids } = parse(undoSchema, body);
    await getDb()
      .delete(transactions)
      .where(and(eq(transactions.userId, userId), inArray(transactions.id, ids)));
  },
};
