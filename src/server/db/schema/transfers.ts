import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { accounts } from './accounts';
import { users } from './auth';

/**
 * Money moved between two accounts of the user. It is neither an income nor an expense, and a single
 * row, so it cannot be left half done.
 */
export const transfers = sqliteTable(
  'transfers',
  {
    id: text().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    amount: integer().notNull(),
    fromAccountId: text('from_account_id')
      .notNull()
      .references(() => accounts.id),
    toAccountId: text('to_account_id')
      .notNull()
      .references(() => accounts.id),
    note: text().notNull().default(''),
    /** YYYY-MM-DD */
    date: text().notNull(),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    check('transfers_amount', sql`${table.amount} > 0`),
    check('transfers_accounts', sql`${table.fromAccountId} <> ${table.toAccountId}`),
    index('transfers_user_date').on(table.userId, table.date),
    index('transfers_from').on(table.fromAccountId),
    index('transfers_to').on(table.toAccountId),
  ],
);
