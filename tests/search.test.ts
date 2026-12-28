import { test } from 'node:test';

import { expect, failure, newId, newUser } from './setup';

const { transactionRepository } = await import('~/server/repositories/transactions');
const { transferRepository } = await import('~/server/repositories/transfers');

test('narrows by kind, days and amounts, with or without a text', async () => {
  const { userId, bank, cash, category } = await newUser();
  for (const [amount, date] of [
    [10_000, '2026-01-05'],
    [20_000, '2026-02-05'],
    [30_000, '2026-03-05'],
  ] as const) {
    await transactionRepository.create(userId, {
      id: newId(),
      type: 'expense',
      amount,
      accountId: bank,
      categoryId: category('Mercado'),
      date,
      note: '',
    });
  }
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
