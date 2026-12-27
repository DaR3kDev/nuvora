import { isNull } from 'drizzle-orm';

import { getDb } from '../db/client';
import { accounts, categories, transactions } from '../db/schema';

const defaultCategories = [
  { name: 'Salario', type: 'income', icon: 'work' },
  { name: 'Otros ingresos', type: 'income', icon: 'savings' },
  { name: 'Mercado', type: 'expense', icon: 'cart' },
  { name: 'Restaurantes', type: 'expense', icon: 'food' },
  { name: 'Transporte', type: 'expense', icon: 'transport' },
  { name: 'Vivienda', type: 'expense', icon: 'home' },
  { name: 'Servicios', type: 'expense', icon: 'bills' },
  { name: 'Salud', type: 'expense', icon: 'health' },
  { name: 'Otros gastos', type: 'expense', icon: 'other' },
] as const;

/**
 * Gives a new user their starting categories. Records saved before sign-in existed have no owner:
 * the first user to register keeps them, and there are none left for the next one.
 */
export async function setUpUser(userId: string) {
  await getDb().transaction(async (tx) => {
    await tx.update(accounts).set({ userId }).where(isNull(accounts.userId));
    await tx.update(transactions).set({ userId }).where(isNull(transactions.userId));
    const claimed = await tx
      .update(categories)
      .set({ userId })
      .where(isNull(categories.userId))
      .returning({ id: categories.id });
    if (claimed.length > 0) return;
    await tx
      .insert(categories)
      .values(
        defaultCategories.map((category) => ({ ...category, id: crypto.randomUUID(), userId })),
      );
  });
}
