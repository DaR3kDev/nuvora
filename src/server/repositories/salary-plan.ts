import { and, asc, between, desc, eq, inArray, ne, sql } from 'drizzle-orm';
import {
  type PartStatus,
  type SalaryMonth,
  type SalaryPlan,
  salaryPlanSchema,
  splitSalary,
} from '~/entities/salary-plan/model/salary-plan';
import { monthSchema } from '~/shared/lib/date';

import { getDb, type Tx } from '../db/client';
import {
  categories,
  pocketMovements,
  pockets,
  salaryParts,
  salaryPlans,
  transactions,
} from '../db/schema';
import { HttpError } from '../http/route';
import { parse } from '../http/validate';

async function getPlan(userId: string): Promise<SalaryPlan | null> {
  const [[plan], parts, classified] = await Promise.all([
    getDb()
      .select({ salary: salaryPlans.salary })
      .from(salaryPlans)
      .where(eq(salaryPlans.userId, userId)),
    getDb()
      .select()
      .from(salaryParts)
      .where(eq(salaryParts.userId, userId))
      .orderBy(asc(salaryParts.position)),
    getDb()
      .select({ id: categories.id, partId: categories.salaryPartId })
      .from(categories)
      .where(eq(categories.userId, userId)),
  ]);
  if (!plan) return null;
  return {
    salary: plan.salary,
    parts: parts.map(({ id, name, percent, kind, pocketId }) => ({
      id,
      name,
      percent,
      kind,
      pocketId,
      categoryIds: classified.filter(({ partId }) => partId === id).map((category) => category.id),
    })),
  };
}

/** Net money that entered each pocket. Moving it from one to another counts in both. */
async function getPocketed(userId: string, first: string, last: string) {
  const movements = await getDb()
    .select({
      from: pocketMovements.fromPocketId,
      to: pocketMovements.toPocketId,
      total: sql<number>`SUM(${pocketMovements.amount})`,
    })
    .from(pocketMovements)
    .where(and(eq(pocketMovements.userId, userId), between(pocketMovements.date, first, last)))
    .groupBy(pocketMovements.fromPocketId, pocketMovements.toPocketId);
  const net = new Map<string, number>();
  for (const { from, to, total } of movements) {
    if (from) net.set(from, (net.get(from) ?? 0) - total);
    if (to) net.set(to, (net.get(to) ?? 0) + total);
  }
  return net;
}

/** Rows of other users are reported as missing. */
async function checkOwned(userId: string, { parts }: SalaryPlan) {
  const categoryIds = parts.flatMap((part) => part.categoryIds);
  const pocketIds = parts.flatMap(({ pocketId }) => pocketId ?? []);
  const partIds = parts.map(({ id }) => id);
  const [ownCategories, ownPockets, taken] = await getDb().batch([
    getDb()
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.userId, userId),
          eq(categories.type, 'expense'),
          inArray(categories.id, categoryIds),
        ),
      ),
    getDb()
      .select({ id: pockets.id })
      .from(pockets)
      .where(and(eq(pockets.userId, userId), inArray(pockets.id, pocketIds))),
    getDb()
      .select({ id: salaryParts.id })
      .from(salaryParts)
      .where(and(ne(salaryParts.userId, userId), inArray(salaryParts.id, partIds))),
  ]);
  if (ownCategories.length < categoryIds.length) {
    throw new HttpError(400, 'Una de las categorías ya no existe.');
  }
  if (ownPockets.length < pocketIds.length) {
    throw new HttpError(400, 'Una de las cajitas ya no existe.');
  }
  if (taken.length > 0) throw new HttpError(409, 'No se pudo guardar esa parte.');
}

const clearParts = (userId: string) =>
  [
    getDb().update(categories).set({ salaryPartId: null }).where(eq(categories.userId, userId)),
    getDb().delete(salaryParts).where(eq(salaryParts.userId, userId)),
  ] as const;

export const salaryPlanRepository = {
  /** The plan of the user and how each part is doing in a month. */
  async getMonth(userId: string, month: string): Promise<SalaryMonth> {
    parse(monthSchema, month);
    const [first, last] = [`${month}-01`, `${month}-31`];
    const inMonth = and(eq(transactions.userId, userId), between(transactions.date, first, last));
    const total = sql<number>`SUM(${transactions.amount})`;
    const [plan, [income], pocketed, expenses] = await Promise.all([
      getPlan(userId),
      getDb()
        .select({ total: sql<number>`COALESCE(${total}, 0)` })
        .from(transactions)
        .where(and(inMonth, eq(transactions.type, 'income'))),
      getPocketed(userId, first, last),
      getDb()
        .select({ id: categories.id, name: categories.name, part: categories.salaryPartId, total })
        .from(transactions)
        .innerJoin(categories, eq(categories.id, transactions.categoryId))
        .where(and(inMonth, eq(transactions.type, 'expense')))
        .groupBy(categories.id)
        .orderBy(desc(total)),
    ]);

    const shared = plan ? (plan.salary ?? income.total) : 0;
    const parts = plan?.parts ?? [];
    const assigned = splitSalary(
      shared,
      parts.map(({ percent }) => percent),
    );

    // Pockets no part asks for count in the savings part without one, when there is only one.
    const chosen = new Set(parts.map(({ pocketId }) => pocketId));
    const rest = [...pocketed].reduce((sum, [id, net]) => (chosen.has(id) ? sum : sum + net), 0);
    const open = parts.filter(({ kind, pocketId }) => kind === 'save' && pocketId === null);
    const restPart = open.length === 1 ? open[0].id : null;

    const status = (partId: string | null, net: number): SalaryMonth['unassigned'] => {
      const own = expenses.filter(({ part }) => part === partId);
      // Taking out older savings does not make this month's savings negative.
      const saved = Math.max(0, net);
      return {
        used: own.reduce((sum, expense) => sum + expense.total, saved),
        pocketed: saved,
        categories: own.map((expense) => ({
          id: expense.id,
          name: expense.name,
          total: expense.total,
        })),
      };
    };
    return {
      plan,
      total: shared,
      parts: parts.map(({ id, name, kind, pocketId }, index): PartStatus => {
        const net = pocketId ? (pocketed.get(pocketId) ?? 0) : id === restPart ? rest : 0;
        return { id, name, kind, assigned: assigned[index], ...status(id, net) };
      }),
      unassigned: status(null, restPart ? 0 : rest),
    };
  },

  /**
   * Replaces the whole plan: its parts and which categories count in each. Sent together, all or
   * nothing: one by one, each part adds a trip to the database, and Turso gives up on a transaction
   * that takes too long.
   */
  async save(userId: string, body: unknown) {
    const input = parse(salaryPlanSchema, body);
    await checkOwned(userId, input);
    const { salary } = input;
    await getDb().batch([
      getDb()
        .insert(salaryPlans)
        .values({ userId, salary })
        .onConflictDoUpdate({ target: salaryPlans.userId, set: { salary } }),
      ...clearParts(userId),
      getDb()
        .insert(salaryParts)
        .values(
          input.parts.map(({ categoryIds, ...part }, position) => ({ ...part, userId, position })),
        ),
      ...input.parts
        .filter(({ categoryIds }) => categoryIds.length > 0)
        .map(({ id, categoryIds }) =>
          getDb()
            .update(categories)
            .set({ salaryPartId: id })
            .where(and(eq(categories.userId, userId), inArray(categories.id, categoryIds))),
        ),
    ]);
  },

  async remove(userId: string) {
    await getDb().batch([
      ...clearParts(userId),
      getDb().delete(salaryPlans).where(eq(salaryPlans.userId, userId)),
    ]);
  },
};

/** A category can only count in a part of the same user. */
export async function checkSalaryPart(tx: Tx, userId: string, partId: string | null) {
  if (partId === null) return;
  const [part] = await tx
    .select({ id: salaryParts.id })
    .from(salaryParts)
    .where(and(eq(salaryParts.id, partId), eq(salaryParts.userId, userId)));
  if (!part) throw new HttpError(400, 'Esa parte del salario ya no existe.');
}
