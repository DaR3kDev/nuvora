import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { users } from './auth';
import { pockets } from './pockets';

/** Exists once a user chooses how to share out their salary. Its parts are in `salaryParts`. */
export const salaryPlans = sqliteTable(
  'salary_plans',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => users.id),
    /** Whole pesos a month. Empty to share out the income of each month. */
    salary: integer(),
  },
  (table) => [check('salary_plans_salary', sql`${table.salary} IS NULL OR ${table.salary} > 0`)],
);

/** What the user wants part of the salary for, with their own name and percentage. */
export const salaryParts = sqliteTable(
  'salary_parts',
  {
    id: text().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    name: text().notNull(),
    /** Up to two decimals: SQLite keeps them in an integer column. */
    percent: integer().notNull(),
    /** Not to go over it, or to reach it. */
    kind: text({ enum: ['spend', 'save'] }).notNull(),
    /** Pocket whose money counts in a `save` part. */
    pocketId: text('pocket_id').references(() => pockets.id),
    position: integer().notNull(),
  },
  (table) => [
    check('salary_parts_percent', sql`${table.percent} BETWEEN 1 AND 100`),
    check('salary_parts_kind', sql`${table.kind} IN ('spend', 'save')`),
    index('salary_parts_user').on(table.userId),
  ],
);
