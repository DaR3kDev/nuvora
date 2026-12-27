import { test } from 'node:test';

import { expect, failure, newId, newUser } from './setup';

const { getDb } = await import('~/server/db/client');
const schema = await import('~/server/db/schema');
const { deleteUserData } = await import('~/server/auth/delete-user-data');
const { transactionRepository } = await import('~/server/repositories/transactions');
const { getHistory } = await import('~/server/repositories/history');
const { exportMovements } = await import('~/server/repositories/export');

async function withExpenses() {
  const user = await newUser();
  const spend = (amount: number, category: string, date: string, note: string) =>
    transactionRepository.create(user.userId, {
      id: newId(),
      type: 'expense',
      amount,
      accountId: user.bank,
      categoryId: user.category(category),
      date,
      note,
    });
  await spend(20_000, 'Restaurantes', '2026-03-05', 'Café con ÑAME');
  await spend(35_000, 'Mercado', '2026-04-30', '100% fruta');
  await spend(5_000, 'Mercado', '2026-05-01', '=1+1;"x"');
  return user;
}

test('searches in every month without minding accents, capitals or dots', async () => {
  const { userId } = await withExpenses();
  const count = async (text: string) => (await transactionRepository.search(userId, text)).count;
  expect(await count('cafe')).toBe(1);
  expect(await count('CAFÉ ñame banco')).toBe(1);
  expect(await count('mercado')).toBe(2);
  expect(await count('35.000')).toBe(1);
  // Nothing in the text works as a wildcard or ends the query.
  expect(await count('%')).toBe(1);
  expect(await count("'; DROP TABLE accounts")).toBe(0);
  expect((await transactionRepository.search(userId, 'mercado')).expense).toBe(40_000);
  expect(await failure(transactionRepository.search(userId, ' '))).toContain('Escribe');
});

test('adds up each month', async () => {
  const { userId } = await withExpenses();
  const { months, categories } = await getHistory(userId, '2026-05');
  expect(months.map(({ expense }) => expense)).toEqual([0, 0, 0, 20_000, 35_000, 5_000]);
  expect(categories.find(({ name }) => name === 'Mercado')?.totals).toEqual([
    0, 0, 0, 0, 35_000, 5_000,
  ]);
});

test('exports text that no spreadsheet runs as a formula', async () => {
  const { userId } = await withExpenses();
  const { count, csv } = await exportMovements(userId);
  expect(count).toBe(3);
  expect(csv).toContain('2026-05-01;Gasto;5000;Banco;;Mercado;;;"\'=1+1;""x"""');
});

test('deletes the data of one user and nothing else', async () => {
  const ana = await withExpenses();
  const luis = await withExpenses();
  await deleteUserData(ana.userId);
  const rows = await getDb().select().from(schema.transactions);
  expect(rows.some(({ userId }) => userId === ana.userId)).toBe(false);
  expect(rows.filter(({ userId }) => userId === luis.userId).length).toBe(3);
});
