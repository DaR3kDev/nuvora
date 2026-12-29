import { test } from 'node:test';

import { newUser } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { budgetRepository } = await import('~/server/repositories/budgets');
const { categoryRepository } = await import('~/server/repositories/categories');

test('adds up only the expenses of its category in the month', async () => {
  const { userId, category, spend } = await newUser();
  const [food, bus] = [category('Mercado'), category('Transporte')];
  await budgetRepository.save(userId, food, { limit: 600_000 });
  expect((await budgetRepository.list(userId, '2026-05')).map(({ spent }) => spent)).toEqual([0]);

  await spend(100_000, 'Mercado', '2026-05-01');
  await spend(50_000, 'Mercado', '2026-05-31');
  await spend(70_000, 'Mercado', '2026-06-01');
  await spend(30_000, 'Transporte', '2026-05-10');
  expect(await budgetRepository.list(userId, '2026-05')).toEqual([
    { id: food, name: 'Mercado', limit: 600_000, spent: 150_000 },
  ]);

  // The one closest to its limit goes first.
  await budgetRepository.save(userId, bus, { limit: 30_000 });
  expect((await budgetRepository.list(userId, '2026-05')).map(({ id }) => id)).toEqual([bus, food]);
  await budgetRepository.remove(userId, bus);
  expect((await budgetRepository.list(userId, '2026-05')).length).toBe(1);
});

test('only accepts own expense categories and a positive limit', async () => {
  const [ana, luis] = [await newUser(), await newUser()];
  const save = (id: string, limit: number) =>
    failure(budgetRepository.save(ana.userId, id, { limit }));
  expect(await save(luis.category('Mercado'), 1000)).toContain('ya no existe');
  expect(await save(ana.category('Salario'), 1000)).toContain('ya no existe');
  expect(await save(ana.category('Mercado'), 0)).toContain('mayor que cero');
  expect((await budgetRepository.list(luis.userId, '2026-05')).length).toBe(0);
});

test('stays when its category is edited, and leaves when it becomes an income', async () => {
  const { userId, category } = await newUser();
  const id = category('Mercado');
  await budgetRepository.save(userId, id, { limit: 1000 });
  const edit = { name: 'Comida', type: 'expense', icon: 'cart', salaryPartId: null };
  await categoryRepository.update(userId, id, edit);
  expect((await budgetRepository.list(userId, '2026-05')).map(({ name }) => name)).toEqual([
    'Comida',
  ]);
  await categoryRepository.update(userId, id, { ...edit, type: 'income' });
  await categoryRepository.update(userId, id, edit);
  expect((await budgetRepository.list(userId, '2026-05')).length).toBe(0);
});
