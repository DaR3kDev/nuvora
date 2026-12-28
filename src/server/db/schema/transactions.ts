import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { accounts } from './accounts';
import { users } from './auth';
import { categories } from './categories';
import { createdAt } from './columns';

export const transactions = sqliteTable(
  'transactions',
  {
    id: text().primaryKey(),
    /** Empty only in rows from before sign-in existed. The first user to register takes them. */
    userId: text('user_id').references(() => users.id),
    type: text({ enum: ['income', 'expense'] }).notNull(),
    amount: integer().notNull(),
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    note: text().notNull().default(''),
    /** Monthly payments of a purchase with a credit card. */
    installments: integer().notNull().default(1),
    /** Local calendar day, YYYY-MM-DD. */
    date: text().notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    check('transactions_type', sql`${table.type} IN ('income', 'expense')`),
    check('transactions_amount', sql`${table.amount} > 0`),
    index('transactions_user_date').on(table.userId, table.date),
    index('transactions_date').on(table.date),
    index('transactions_account').on(table.accountId),
    index('transactions_category').on(table.categoryId),
  ],
);
