import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { users } from './auth';

export const categories = sqliteTable(
  'categories',
  {
    id: text().primaryKey(),
    /** Empty only in rows from before sign-in existed. The first user to register takes them. */
    userId: text('user_id').references(() => users.id),
    name: text().notNull(),
    type: text({ enum: ['income', 'expense'] }).notNull(),
    icon: text().notNull(),
    /**
     * Id of the part of the salary its expenses count in. Empty for incomes and unclassified
     * expenses. Not a foreign key: saving the plan replaces its parts and sets this again.
     */
    salaryPartId: text('salary_part'),
    /** The most to spend in it each month. Empty without a budget and for incomes. */
    monthlyLimit: integer('monthly_limit'),
  },
  (table) => [
    check('categories_type', sql`${table.type} IN ('income', 'expense')`),
    index('categories_user').on(table.userId),
  ],
);
