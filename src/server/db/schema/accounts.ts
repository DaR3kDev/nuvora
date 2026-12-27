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
  },
  (table) => [
    check('accounts_type', sql`${table.type} IN ('cash', 'bank', 'savings', 'card')`),
    index('accounts_user').on(table.userId),
  ],
);
