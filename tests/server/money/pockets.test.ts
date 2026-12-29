import { test } from 'node:test';

import { newId, newPocket, newUser } from '../../support/database';
import { expect } from '../../support/expect';

const { pocketRepository } = await import('~/server/repositories/pockets');
const { transactionRepository } = await import('~/server/repositories/transactions');

test('shares an expense corrected to an income among the pockets', async () => {
  const { userId, bank, category } = await newUser();
  const pocket = await newPocket(userId, bank, { incomePercent: 10 });
  const saved = async () => (await pocketRepository.get(userId, pocket)).balance;
  const id = newId();
  const expense = {
    type: 'expense',
    amount: 500000,
    accountId: bank,
    categoryId: category('Mercado'),
    date: '2026-05-10',
    note: '',
  };
  const income = { ...expense, type: 'income', categoryId: category('Salario') };
  await transactionRepository.create(userId, { ...expense, id });
  await transactionRepository.update(userId, id, income);
  expect(await saved()).toBe(50000);
  await transactionRepository.update(userId, id, expense);
  expect(await saved()).toBe(0);
  await transactionRepository.update(userId, id, income);
  expect(await saved()).toBe(50000);
});
