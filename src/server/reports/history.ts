import { and, between, eq, sql } from 'drizzle-orm';
import { HISTORY_MONTHS, type History } from '~/entities/history/model/history';
import { monthSchema, rangeOf, shiftMonth } from '~/shared/lib/date';

import { getDb } from '../db/client';
import { categories, transactions } from '../db/schema';
import { parse } from '../http/validate';

/** Totals of the months up to `last`, to compare them. */
export async function getHistory(userId: string, last: string): Promise<History> {
  parse(monthSchema, last);
  const months = Array.from({ length: HISTORY_MONTHS }, (_, index) =>
    shiftMonth(last, index + 1 - HISTORY_MONTHS),
  );
  const ranges = months.map(rangeOf);
  // The place in `months` of the one each movement belongs to.
  const ends = ranges.map(
    ([, end], index) => sql`WHEN ${transactions.date} <= ${end} THEN ${index}`,
  );
  const position = sql<number>`CASE ${sql.join(ends, sql` `)} END`.as('position');
  const rows = await getDb()
    .select({
      position,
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
        between(transactions.date, ranges[0][0], rangeOf(last)[1]),
      ),
    )
    .groupBy(sql`${position}`, transactions.type, categories.id);

  const history: History = {
    months: months.map((value) => ({ month: value, income: 0, expense: 0 })),
    categories: [],
  };
  const byId = new Map<string, History['categories'][number]>();
  for (const { position: index, type, id, name, total } of rows) {
    history.months[index][type] += total;
    if (type === 'income') continue;
    const category = byId.get(id) ?? { id, name, totals: months.map(() => 0) };
    category.totals[index] += total;
    byId.set(id, category);
  }
  history.categories = [...byId.values()];
  return history;
}
