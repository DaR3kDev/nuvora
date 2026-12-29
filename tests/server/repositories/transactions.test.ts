import { test } from 'node:test';

import { formatMoney } from '~/shared/lib/money';

import { newId, newUser, withExpenses } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { transactionRepository } = await import('~/server/repositories/transactions');
const { transferRepository } = await import('~/server/repositories/transfers');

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

test('finds an amount written the way the app shows it', async () => {
  const { userId, spend } = await newUser();
  await spend(50_000, 'Mercado', '2026-05-10');
  const count = async (text: string) => (await transactionRepository.search(userId, text)).count;
  for (const text of ['50.000', '$50.000', '$ 50.000', formatMoney(50000), 'mercado $ 50.000']) {
    expect(await count(text)).toBe(1);
  }
  expect(await count('$ 60.000')).toBe(0);
  expect(await count('$')).toBe(0);
});

test('narrows by kind, days and amounts, with or without a text', async () => {
  const { userId, bank, cash, spend } = await newUser();
  await spend(10_000, 'Mercado', '2026-01-05');
  await spend(20_000, 'Mercado', '2026-02-05');
  await spend(30_000, 'Mercado', '2026-03-05');
  await transferRepository.create(userId, {
    id: newId(),
    amount: 20_000,
    fromAccountId: bank,
    toAccountId: cash,
    date: '2026-02-10',
    note: 'Cajero',
  });
  const find = async (text: string, filters = {}) => {
    const { count, transfers } = await transactionRepository.search(userId, text, filters);
    return [count, transfers.length];
  };
  expect(await find('cajero')).toEqual([0, 1]);
  expect(await find('20.000')).toEqual([1, 1]);
  expect(await find('', { min: 20_000 })).toEqual([2, 1]);
  expect(await find('', { min: 20_000, max: 20_000, kind: 'expense' })).toEqual([1, 0]);
  expect(await find('', { kind: 'transfer' })).toEqual([0, 1]);
  expect(await find('mercado', { from: '2026-01-05', to: '2026-02-05' })).toEqual([2, 0]);
  expect(await failure(transactionRepository.search(userId, '', {}))).toContain('Escribe qué');
  expect(await failure(transactionRepository.search(userId, 'a', { from: 'ayer' }))).toContain(
    'fecha',
  );
});
