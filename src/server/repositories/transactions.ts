import { and, between, desc, eq, sql } from 'drizzle-orm';
import type { CategoryIcon } from '~/entities/category/model/category';
import {
  type SearchFilters,
  type Transaction,
  type TransactionInput,
  type TransactionSearch,
  transactionSchema,
} from '~/entities/transaction/model/transaction';
import { monthSchema, rangeOf } from '~/shared/lib/date';

import { getDb, type Tx } from '../db/client';
import { accounts, categories, transactions } from '../db/schema';
import { HttpError } from '../http/route';
import { parse, parseNewId, wasSaved } from '../http/validate';
import { distributeIncome, reverseIncome } from '../rules/income-distribution';
import { checkOpenAccounts } from '../rules/open-accounts';
import { matches, searchSchema } from '../rules/text-search';
import { transferRepository } from './transfers';

const notFound = () => new HttpError(404, 'Ese movimiento ya no existe.');

const owned = (userId: string, id: string) =>
  and(eq(transactions.id, id), eq(transactions.userId, userId));

const MAX_FOUND = 100;

const relations = {
  account: { columns: { name: true } },
  category: { columns: { name: true, icon: true } },
} as const;

type Row = TransactionInput & {
  id: string;
  account: { name: string };
  category: { name: string; icon: string };
};

function toTransaction({ account, category, ...row }: Row): Transaction {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount,
    accountId: row.accountId,
    categoryId: row.categoryId,
    note: row.note,
    date: row.date,
    installments: row.installments,
    accountName: account.name,
    categoryName: category.name,
    categoryIcon: category.icon as CategoryIcon,
  };
}

/** The account and category must belong to the user, and the category must match the type. */
export async function checkReferences(
  tx: Tx,
  userId: string,
  input: TransactionInput,
  /** The account it already had. */
  kept?: string,
) {
  const [[category]] = await Promise.all([
    tx
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.id, input.categoryId),
          eq(categories.userId, userId),
          eq(categories.type, input.type),
        ),
      ),
    checkOpenAccounts(tx, userId, [input.accountId], kept ? [kept] : []),
  ]);
  if (!category) {
    throw new HttpError(400, 'Elige una categoría del mismo tipo que el movimiento.');
  }
}

export const transactionRepository = {
  async list(userId: string, month: string) {
    parse(monthSchema, month);
    const rows = await getDb().query.transactions.findMany({
      where: and(eq(transactions.userId, userId), between(transactions.date, ...rangeOf(month))),
      orderBy: [desc(transactions.date), desc(transactions.createdAt)],
      with: relations,
    });
    return rows.map(toTransaction);
  },

  /** In every month. The totals count all of them, even those past the limit. */
  async search(
    userId: string,
    text: string,
    filters: Record<keyof SearchFilters, unknown> | SearchFilters = {},
  ): Promise<TransactionSearch> {
    const search = parse(searchSchema, { ...filters, text });
    const { kind } = search;
    const where = and(
      eq(transactions.userId, userId),
      kind === 'transfer' ? sql`0` : kind && eq(transactions.type, kind),
      matches(search, {
        text: sql`${transactions.note} || ' ' || ${categories.name} || ' ' || ${accounts.name}`,
        amount: transactions.amount,
        date: transactions.date,
      }),
    );
    const db = getDb();
    const [found, totals, transfers] = await Promise.all([
      db
        .select({
          id: transactions.id,
          type: transactions.type,
          amount: transactions.amount,
          accountId: transactions.accountId,
          categoryId: transactions.categoryId,
          note: transactions.note,
          date: transactions.date,
          installments: transactions.installments,
          accountName: accounts.name,
          categoryName: categories.name,
          categoryIcon: sql<CategoryIcon>`${categories.icon}`,
        })
        .from(transactions)
        .innerJoin(accounts, eq(accounts.id, transactions.accountId))
        .innerJoin(categories, eq(categories.id, transactions.categoryId))
        .where(where)
        .orderBy(desc(transactions.date), desc(transactions.createdAt))
        .limit(MAX_FOUND),
      db
        .select({
          type: transactions.type,
          count: sql<number>`COUNT(*)`,
          total: sql<number>`SUM(${transactions.amount})`,
        })
        .from(transactions)
        .innerJoin(accounts, eq(accounts.id, transactions.accountId))
        .innerJoin(categories, eq(categories.id, transactions.categoryId))
        .where(where)
        .groupBy(transactions.type),
      kind && kind !== 'transfer' ? [] : transferRepository.search(userId, search, MAX_FOUND),
    ]);
    const totalOf = (type: Transaction['type']) =>
      totals.find((row) => row.type === type)?.total ?? 0;
    return {
      transactions: found,
      count: totals.reduce((sum, row) => sum + row.count, 0),
      income: totalOf('income'),
      expense: totalOf('expense'),
      transfers,
    };
  },

  async get(userId: string, id: string) {
    const row = await getDb().query.transactions.findFirst({
      where: owned(userId, id),
      with: relations,
    });
    if (!row) throw notFound();
    return toTransaction(row);
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(transactionSchema, body);
    await getDb().transaction(async (tx) => {
      const [existing] = await tx.select().from(transactions).where(eq(transactions.id, id));
      if (wasSaved(existing, userId, input, notFound)) return;
      await checkReferences(tx, userId, input);
      await tx.insert(transactions).values({ ...input, id, userId });
      if (input.type === 'income') await distributeIncome(tx, userId, { ...input, id });
    });
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const input = parse(transactionSchema, body);
    await getDb().transaction(async (tx) => {
      const [current] = await tx.select().from(transactions).where(owned(userId, id));
      if (!current) throw notFound();
      await checkReferences(tx, userId, input, current.accountId);
      await tx.update(transactions).set(input).where(owned(userId, id));

      const moneyChanged =
        current.type !== input.type ||
        current.amount !== input.amount ||
        current.accountId !== input.accountId;
      if (!moneyChanged) return;
      // Incomes that were never shared out stay that way when they are corrected. An expense was not
      // an income until now, so it is shared out like a new one.
      const shared = await reverseIncome(tx, userId, id);
      if (input.type === 'income' && (shared || current.type === 'expense')) {
        await distributeIncome(tx, userId, { ...input, id });
      }
    });
    return { id };
  },

  async remove(userId: string, id: string) {
    await getDb().transaction(async (tx) => {
      const deleted = await tx
        .delete(transactions)
        .where(owned(userId, id))
        .returning({ id: transactions.id });
      if (deleted.length === 0) throw notFound();
      await reverseIncome(tx, userId, id);
    });
  },
};
