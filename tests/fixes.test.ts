import { test } from 'node:test';

import { formatDay } from '~/shared/lib/date';
import { formatMoney, readMoney } from '~/shared/lib/money';

import { expect, newId, newUser } from './setup';

const { pocketRepository } = await import('~/server/repositories/pockets');
const { transactionRepository } = await import('~/server/repositories/transactions');

test('shares an expense corrected to an income among the pockets', async () => {
  const { userId, bank, category } = await newUser();
  const pocket = newId();
  await pocketRepository.create(userId, {
    id: pocket,
    name: 'Ahorro',
    description: '',
    accountId: bank,
    goalAmount: null,
    deadline: null,
    autoAmount: null,
    autoDay: null,
    incomePercent: 10,
  });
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

test('finds an amount written the way the app shows it', async () => {
  const { userId, bank, category } = await newUser();
  await transactionRepository.create(userId, {
    id: newId(),
    type: 'expense',
    amount: 50000,
    accountId: bank,
    categoryId: category('Mercado'),
    date: '2026-05-10',
    note: '',
  });
  const count = async (text: string) => (await transactionRepository.search(userId, text)).count;
  for (const text of ['50.000', '$50.000', '$ 50.000', formatMoney(50000), 'mercado $ 50.000']) {
    expect(await count(text)).toBe(1);
  }
  expect(await count('$ 60.000')).toBe(0);
  expect(await count('$')).toBe(0);
});

test('writes the year of the days that are not from this one', () => {
  expect(formatDay('2026-12-25', '2026-12-27')).toBe('Viernes 25 de diciembre');
  expect(formatDay('2025-12-25', '2026-12-27')).toBe('Jueves 25 de diciembre de 2025');
  expect(formatDay('2026-12-31', '2027-01-01')).toBe('Ayer');
});

test('reads a pasted amount without its cents', () => {
  expect(readMoney('$ 35.000,00')).toBe(35000);
  expect(readMoney('$ 1.20')).toBe(120);
  expect(readMoney('$ 1.200')).toBe(1200);
  expect(readMoney('1,200')).toBe(1200);
  expect(readMoney('')).toBe(0);
});
