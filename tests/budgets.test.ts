import { test } from 'node:test';

import { expect, failure, newId, newUser } from './setup';

const { budgetRepository } = await import('~/server/repositories/budgets');
const { categoryRepository } = await import('~/server/repositories/categories');
const { transactionRepository } = await import('~/server/repositories/transactions');

test('adds up only the expenses of its category in the month', async () => {
  const { userId, bank, category } = await newUser();
  const [food, bus] = [category('Mercado'), category('Transporte')];
  const spend = (categoryId: string, amount: number, date: string) =>
    transactionRepository.create(userId, {
      id: newId(),
      type: 'expense',
      amount,
      accountId: bank,
      categoryId,
      date,
      note: '',
    });
  await budgetRepository.save(userId, food, { limit: 600_000 });
  expect((await budgetRepository.list(userId, '2026-05')).map(({ spent }) => spent)).toEqual([0]);

  await spend(food, 100_000, '2026-05-01');
  await spend(food, 50_000, '2026-05-31');
  await spend(food, 70_000, '2026-06-01');
  await spend(bus, 30_000, '2026-05-10');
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
