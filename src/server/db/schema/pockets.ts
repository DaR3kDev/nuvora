import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { accounts } from './accounts';
import { users } from './auth';

/**
 * Money set aside inside an account. Its balance is never stored: it is the sum of its movements.
 */
export const pockets = sqliteTable(
  'pockets',
  {
    id: text().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id),
    name: text().notNull(),
    description: text().notNull().default(''),
    goalAmount: integer('goal_amount'),
    /** YYYY-MM-DD */
    deadline: text(),
    status: text({ enum: ['active', 'paused', 'completed', 'archived'] })
      .notNull()
      .default('active'),
    /** Fixed contribution every month, on `autoDay`. Both are set or both are empty. */
    autoAmount: integer('auto_amount'),
    autoDay: integer('auto_day'),
    /** Contributions due before this day are not made. YYYY-MM-DD */
    autoSince: text('auto_since'),
    /**
     * Share of each income of the account that goes to this pocket. Up to two decimals: SQLite keeps
     * them in an integer column.
     */
    incomePercent: integer('income_percent').notNull().default(0),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    check('pockets_status', sql`${table.status} IN ('active', 'paused', 'completed', 'archived')`),
    check('pockets_goal', sql`${table.goalAmount} IS NULL OR ${table.goalAmount} > 0`),
    check(
      'pockets_auto',
      sql`(${table.autoAmount} IS NULL AND ${table.autoDay} IS NULL AND ${table.autoSince} IS NULL)
        OR (${table.autoAmount} > 0 AND ${table.autoDay} IS NOT NULL AND ${table.autoDay} BETWEEN 1 AND 28 AND ${table.autoSince} IS NOT NULL)`,
    ),
    check('pockets_percent', sql`${table.incomePercent} BETWEEN 0 AND 100`),
    index('pockets_user').on(table.userId),
    index('pockets_account').on(table.accountId),
  ],
);

/**
 * Append-only history of pocket money. Rows are never edited or deleted: mistakes are corrected
 * with a new movement. A transfer is a single row, so it cannot be left half done.
 */
export const pocketMovements = sqliteTable(
  'pocket_movements',
  {
    /** Chosen by the client, or derived from what caused it, so a retry cannot repeat it. */
    id: text().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    type: text({ enum: ['deposit', 'withdrawal', 'transfer'] }).notNull(),
    origin: text({ enum: ['manual', 'schedule', 'income', 'reversal'] }).notNull(),
    amount: integer().notNull(),
    fromPocketId: text('from_pocket_id').references(() => pockets.id),
    toPocketId: text('to_pocket_id').references(() => pockets.id),
    /** Income behind an automatic movement. Not a foreign key: the history outlives the income. */
    sourceTransactionId: text('source_transaction_id'),
    note: text().notNull().default(''),
    /** YYYY-MM-DD */
    date: text().notNull(),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => [
    check('pocket_movements_amount', sql`${table.amount} > 0`),
    check(
      'pocket_movements_origin',
      sql`${table.origin} IN ('manual', 'schedule', 'income', 'reversal')`,
    ),
    check(
      'pocket_movements_pockets',
      sql`(${table.type} = 'deposit' AND ${table.fromPocketId} IS NULL AND ${table.toPocketId} IS NOT NULL)
        OR (${table.type} = 'withdrawal' AND ${table.fromPocketId} IS NOT NULL AND ${table.toPocketId} IS NULL)
        OR (${table.type} = 'transfer' AND ${table.fromPocketId} IS NOT NULL AND ${table.toPocketId} IS NOT NULL
          AND ${table.fromPocketId} <> ${table.toPocketId})`,
    ),
    index('pocket_movements_user').on(table.userId),
    index('pocket_movements_from').on(table.fromPocketId),
    index('pocket_movements_to').on(table.toPocketId),
    index('pocket_movements_source').on(table.sourceTransactionId),
  ],
);
