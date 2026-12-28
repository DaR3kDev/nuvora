import { and, eq, inArray, ne } from 'drizzle-orm';
import { type SalaryPlan, salaryPlanSchema } from '~/entities/salary-plan/model/salary-plan';

import { getDb, type Tx } from '../db/client';
import { categories, pockets, salaryParts, salaryPlans } from '../db/schema';
import { HttpError } from '../http/route';
import { parse } from '../http/validate';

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
