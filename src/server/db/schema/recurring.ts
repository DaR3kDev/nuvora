import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { accounts } from './accounts';
import { users } from './auth';
import { categories } from './categories';

/** An income or expense that repeats. On each of its dates it becomes a row of `transactions`. */
export const recurring = sqliteTable(
  'recurring_transactions',
  {
    id: text().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    type: text({ enum: ['income', 'expense'] }).notNull(),
    amount: integer().notNull(),
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    note: text().notNull().default(''),
    frequency: text({ enum: ['weekly', 'fortnight', 'monthly', 'yearly'] }).notNull(),
    /** Sets the day of the week, month or year. A 31 is kept through the shorter months. */
    startDate: text('start_date').notNull(),
    /** The first date that is not recorded yet. YYYY-MM-DD */
    nextDate: text('next_date').notNull(),
    active: integer({ mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    check('recurring_type', sql`${table.type} IN ('income', 'expense')`),
    check('recurring_amount', sql`${table.amount} > 0`),
    check(
      'recurring_frequency',
      sql`${table.frequency} IN ('weekly', 'fortnight', 'monthly', 'yearly')`,
    ),
    index('recurring_user').on(table.userId),
    index('recurring_account').on(table.accountId),
    index('recurring_category').on(table.categoryId),
  ],
);
