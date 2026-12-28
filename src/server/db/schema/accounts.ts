import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { users } from './auth';

export const accounts = sqliteTable(
  'accounts',
  {
    id: text().primaryKey(),
    /** Empty only in rows from before sign-in existed. The first user to register takes them. */
    userId: text('user_id').references(() => users.id),
    name: text().notNull(),
    type: text({ enum: ['cash', 'bank', 'savings', 'card'] }).notNull(),
    initialBalance: integer('initial_balance').notNull().default(0),
    /** Out of the lists to choose from. Its movements still count. */
    archived: integer({ mode: 'boolean' }).notNull().default(false),
    /** The rest is only for credit cards. The days go up to 31, and short months use their last. */
    creditLimit: integer('credit_limit'),
    cutoffDay: integer('cutoff_day'),
    paymentDay: integer('payment_day'),
  },
  (table) => [
    check('accounts_type', sql`${table.type} IN ('cash', 'bank', 'savings', 'card')`),
    index('accounts_user').on(table.userId),
  ],
);
