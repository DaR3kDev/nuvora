import { and, eq, notExists, or, sql } from 'drizzle-orm';
import { type Category, categorySchema } from '~/entities/category/model/category';

import { byName } from '../db/by-name';
import { getDb } from '../db/client';
import { categories, recurring, transactions } from '../db/schema';
import { HttpError } from '../http/route';
import { checkSameRecord, parse, parseNewId } from '../http/validate';
import { checkSalaryPart } from './salary-plan';

const notFound = () => new HttpError(404, 'Esa categoría ya no existe.');

const owned = (userId: string, id: string) =>
  and(eq(categories.id, id), eq(categories.userId, userId));

const unused = (id: string) =>
  and(
    notExists(getDb().select().from(transactions).where(eq(transactions.categoryId, id))),
    notExists(getDb().select().from(recurring).where(eq(recurring.categoryId, id))),
  );

const columns = {
  id: categories.id,
  name: categories.name,
  type: categories.type,
  icon: sql<Category['icon']>`${categories.icon}`,
  salaryPartId: categories.salaryPartId,
};

export const categoryRepository = {
  list(userId: string): Promise<Category[]> {
    return getDb()
      .select(columns)
      .from(categories)
      .where(eq(categories.userId, userId))
      .orderBy(byName(categories.name));
  },

  async get(userId: string, id: string): Promise<Category> {
    const [category] = await getDb().select(columns).from(categories).where(owned(userId, id));
    if (!category) throw notFound();
    return category;
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(categorySchema, body);
    await getDb().transaction(async (tx) => {
      await checkSalaryPart(tx, userId, input.salaryPartId);
      await tx
        .insert(categories)
        .values({ ...input, id, userId })
        .onConflictDoNothing();
    });
    checkSameRecord(await this.get(userId, id), input);
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const input = parse(categorySchema, body);
    // Changing the type of a used category would contradict its existing movements.
    const updated = await getDb().transaction(async (tx) => {
      await checkSalaryPart(tx, userId, input.salaryPartId);
      return (
        tx
          .update(categories)
          // An income has no budget.
          .set(input.type === 'income' ? { ...input, monthlyLimit: null } : input)
          .where(and(owned(userId, id), or(eq(categories.type, input.type), unused(id))))
          .returning({ id: categories.id })
      );
    });
    if (updated.length === 0) {
      await this.get(userId, id);
      throw new HttpError(409, 'No puedes cambiar el tipo: la categoría ya tiene movimientos.');
    }
    return { id };
  },

  async remove(userId: string, id: string) {
    const deleted = await getDb()
      .delete(categories)
      .where(and(owned(userId, id), unused(id)))
      .returning({ id: categories.id });
    if (deleted.length === 0) {
      await this.get(userId, id);
      throw new HttpError(409, 'No se puede eliminar: la categoría tiene movimientos.');
    }
  },
};
