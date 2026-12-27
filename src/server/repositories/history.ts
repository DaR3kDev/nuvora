import { and, between, eq, sql } from 'drizzle-orm';
import { HISTORY_MONTHS, type History } from '~/entities/history/model/history';
import { monthSchema, shiftMonth } from '~/shared/lib/date';

import { getDb } from '../db/client';
import { categories, transactions } from '../db/schema';
import { parse } from '../http/validate';

/** Totals of the months up to `last`, to compare them. */
export async function getHistory(userId: string, last: string): Promise<History> {
  parse(monthSchema, last);
  const months = Array.from({ length: HISTORY_MONTHS }, (_, index) =>
    shiftMonth(last, index + 1 - HISTORY_MONTHS),
  );
  const month = sql<string>`SUBSTR(${transactions.date}, 1, 7)`;
  const rows = await getDb()
    .select({
      month,
      type: transactions.type,
      id: categories.id,
      name: categories.name,
      total: sql<number>`SUM(${transactions.amount})`,
    })
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(
      and(
        eq(transactions.userId, userId),
        between(transactions.date, `${months[0]}-01`, `${last}-31`),
      ),
    )
    .groupBy(month, transactions.type, categories.id);

  const history: History = {
    months: months.map((value) => ({ month: value, income: 0, expense: 0 })),
    categories: [],
  };
  const byId = new Map<string, History['categories'][number]>();
  for (const { month: value, type, id, name, total } of rows) {
    const index = months.indexOf(value);
    history.months[index][type] += total;
    if (type === 'income') continue;
    const category = byId.get(id) ?? { id, name, totals: months.map(() => 0) };
    category.totals[index] += total;
    byId.set(id, category);
  }
  history.categories = [...byId.values()];
  return history;
}
