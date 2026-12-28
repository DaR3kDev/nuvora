import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { accounts } from './accounts';
import { createdAt, ownerId } from './columns';

/** Money borrowed (`owe`) or lent (`lent`). What is left is never stored: see `debtPayments`. */
export const debts = sqliteTable(
  'debts',
  {
    id: text().primaryKey(),
    userId: ownerId(),
    kind: text({ enum: ['owe', 'lent'] }).notNull(),
    person: text().notNull(),
    amount: integer().notNull(),
    /** Where the money arrived or left from. Empty when it changed no account. */
    accountId: text('account_id').references(() => accounts.id),
    note: text().notNull().default(''),
    /** YYYY-MM-DD */
    date: text().notNull(),
    dueDate: text('due_date'),
    createdAt: createdAt(),
  },
  (table) => [
    check('debts_kind', sql`${table.kind} IN ('owe', 'lent')`),
    check('debts_amount', sql`${table.amount} > 0`),
    index('debts_user').on(table.userId),
    index('debts_account').on(table.accountId),
  ],
);

export const debtPayments = sqliteTable(
  'debt_payments',
  {
    id: text().primaryKey(),
    userId: ownerId(),
    debtId: text('debt_id')
      .notNull()
      .references(() => debts.id),
    amount: integer().notNull(),
    accountId: text('account_id').references(() => accounts.id),
    /** YYYY-MM-DD */
    date: text().notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    check('debt_payments_amount', sql`${table.amount} > 0`),
    index('debt_payments_user').on(table.userId),
    index('debt_payments_debt').on(table.debtId),
    index('debt_payments_account').on(table.accountId),
  ],
);
