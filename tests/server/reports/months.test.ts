import { test } from 'node:test';

import { shiftMonth } from '~/shared/lib/date';

import { newId, newUser } from '../../support/database';
import { expect } from '../../support/expect';

const { budgetRepository } = await import('~/server/repositories/budgets');
const { getHistory } = await import('~/server/reports/history');
const { getSalaryMonth } = await import('~/server/reports/salary-month');
const { getSummary } = await import('~/server/reports/summary');
const { transactionRepository } = await import('~/server/repositories/transactions');
const { transferRepository } = await import('~/server/repositories/transfers');

test('everything adds up the same movements in the same month', async () => {
  const { userId, bank, cash, category } = await newUser();
  const food = category('Mercado');
  await budgetRepository.save(userId, food, { limit: 500_000 });
  const add = (type: 'income' | 'expense', amount: number, date: string) =>
    transactionRepository.create(userId, {
      id: newId(),
      type,
      amount,
      date,
      accountId: bank,
      categoryId: type === 'income' ? category('Salario') : food,
      note: '',
    });
  // The days on each side of the limits.
  await add('expense', 1, '2026-04-24');
  await add('income', 2_000, '2026-04-25');
  await add('expense', 10, '2026-04-25');
  await add('expense', 100, '2026-05-24');
  await add('expense', 1_000, '2026-05-25');
  for (const date of ['2026-04-24', '2026-04-25', '2026-05-24', '2026-05-25']) {
    await transferRepository.create(userId, {
      id: newId(),
      fromAccountId: bank,
      toAccountId: cash,
      amount: 5,
      date,
      note: '',
    });
  }

  const month = '2026-05~25';
  const { income, expense, expensesByCategory } = await getSummary(userId, month);
  expect([income, expense, expensesByCategory[0].total]).toEqual([2_000, 110, 110]);
  expect((await transactionRepository.list(userId, month)).length).toBe(3);
  expect((await transferRepository.list(userId, month)).length).toBe(2);
  expect((await budgetRepository.list(userId, month))[0].spent).toBe(110);
  expect((await getSalaryMonth(userId, month)).unassigned.used).toBe(110);
  const { months, categories } = await getHistory(userId, shiftMonth(month, 1));
  expect(months.slice(3).map((one) => [one.month, one.income, one.expense])).toEqual([
    ['2026-04~25', 0, 1],
    ['2026-05~25', 2_000, 110],
    ['2026-06~25', 0, 1_000],
  ]);
  expect(categories[0].totals).toEqual([0, 0, 0, 1, 110, 1_000]);
  // Without another start, the months are still those of the calendar.
  expect((await getSummary(userId, '2026-05')).expense).toBe(1_100);
});
