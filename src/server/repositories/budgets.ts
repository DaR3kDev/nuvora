import { and, between, eq, isNotNull, sql } from 'drizzle-orm';
import { type Budget, budgetSchema } from '~/entities/budget/model/budget';
import { monthSchema, rangeOf } from '~/shared/lib/date';

import { byName } from '../db/by-name';
import { getDb } from '../db/client';
import { categories, transactions } from '../db/schema';
import { HttpError } from '../http/route';
import { parse } from '../http/validate';

/** A budget is the limit of an expense category, so it has the id of the category. */
async function setLimit(userId: string, categoryId: string, monthlyLimit: number | null) {
  const updated = await getDb()
    .update(categories)
    .set({ monthlyLimit })
    .where(
      and(
        eq(categories.id, categoryId),
        eq(categories.userId, userId),
        eq(categories.type, 'expense'),
      ),
    )
    .returning({ id: categories.id });
  if (updated.length === 0) throw new HttpError(404, 'Esa categoría de gastos ya no existe.');
}

export const budgetRepository = {
  /** How each one is doing in a month. The closest to its limit goes first. */
  async list(userId: string, month: string): Promise<Budget[]> {
    parse(monthSchema, month);
    const budgets = await getDb()
      .select({
        id: categories.id,
        name: categories.name,
        limit: sql<number>`${categories.monthlyLimit}`,
        spent: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`,
      })
      .from(categories)
      .leftJoin(
        transactions,
        and(
          eq(transactions.categoryId, categories.id),
          eq(transactions.userId, userId),
          between(transactions.date, ...rangeOf(month)),
        ),
      )
      .where(and(eq(categories.userId, userId), isNotNull(categories.monthlyLimit)))
      .groupBy(categories.id)
      .orderBy(byName(categories.name));
    return budgets.sort((a, b) => b.spent / b.limit - a.spent / a.limit);
  },

  async save(userId: string, categoryId: string, body: unknown) {
    const { limit } = parse(budgetSchema, body);
    await setLimit(userId, categoryId, limit);
    return { id: categoryId };
  },

  /** The category and its expenses stay. */
  remove: (userId: string, categoryId: string) => setLimit(userId, categoryId, null),
};
