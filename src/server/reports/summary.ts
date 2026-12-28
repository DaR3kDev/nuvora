import { and, between, desc, eq, sql } from 'drizzle-orm';
import type { CategoryTotal, Summary } from '~/entities/summary/model/summary';
import { monthSchema, rangeOf } from '~/shared/lib/date';

import { getDb } from '../db/client';
import { categories, transactions } from '../db/schema';
import { parse } from '../http/validate';
import { accountRepository } from '../repositories/accounts';

export async function getSummary(userId: string, month: string): Promise<Summary> {
  parse(monthSchema, month);
  const db = getDb();
  const inMonth = and(
    eq(transactions.userId, userId),
    between(transactions.date, ...rangeOf(month)),
  );
  const total = sql<number>`SUM(${transactions.amount})`;
  const [accounts, totals, expensesByCategory] = await Promise.all([
    accountRepository.list(userId),
    db
      .select({ type: transactions.type, total })
      .from(transactions)
      .where(inMonth)
      .groupBy(transactions.type),
    db
      .select({
        id: categories.id,
        name: categories.name,
        icon: sql<CategoryTotal['icon']>`${categories.icon}`,
        total,
      })
      .from(transactions)
      .innerJoin(categories, eq(categories.id, transactions.categoryId))
      .where(and(inMonth, eq(transactions.type, 'expense')))
      .groupBy(categories.id)
      .orderBy(desc(total)),
  ]);
  return {
    balance: accounts.reduce((sum, account) => sum + account.balance, 0),
    reserved: accounts.reduce((sum, account) => sum + account.reserved, 0),
    accountCount: accounts.length,
    income: totals.find(({ type }) => type === 'income')?.total ?? 0,
    expense: totals.find(({ type }) => type === 'expense')?.total ?? 0,
    expensesByCategory,
  };
}
