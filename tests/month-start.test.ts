import { test } from 'node:test';

import { debtEntries } from '~/entities/debt/model/debt';
import {
  daysLeftIn,
  formatMonth,
  formatRange,
  monthAt,
  monthSchema,
  rangeOf,
  shiftMonth,
} from '~/shared/lib/date';

import { expect, newId, newUser } from './setup';

const { budgetRepository } = await import('~/server/repositories/budgets');
const { getHistory } = await import('~/server/reports/history');
const { getSalaryMonth } = await import('~/server/reports/salary-month');
const { getSummary } = await import('~/server/reports/summary');
const { transactionRepository } = await import('~/server/repositories/transactions');
const { transferRepository } = await import('~/server/repositories/transfers');

const next = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);

test('every day belongs to one month, whatever day it starts on', () => {
  for (let start = 1; start <= 31; start++) {
    let before = monthAt('2023-12-31', start);
    for (let day = '2024-01-01'; day < '2028-03-02'; day = next(day)) {
      const month = monthAt(day, start);
      const [first, last] = rangeOf(month);
      expect(day >= first && day <= last && monthSchema.safeParse(month).success).toBe(true);
      // From one day to the next, the same month or the one that follows on its first day.
      expect(month).toBe(day === first ? shiftMonth(before, 1) : before);
      expect(next(last)).toBe(rangeOf(shiftMonth(month, 1))[0]);
      if (start === 1) expect(month).toBe(day.slice(0, 7));
      before = month;
    }
  }
});

test('names the month after the one the money is for', () => {
  const month = monthAt('2026-12-28', 25);
  expect(formatMonth(month)).toBe('Enero 2027');
  expect(formatRange(month)).toBe('Del 25 de diciembre al 24 de enero');
  expect(daysLeftIn(month, '2026-12-28')).toBe(28);
  expect(daysLeftIn(month, '2027-01-24')).toBe(1);
  expect(daysLeftIn(month, '2027-01-25')).toBe(0);
  expect(formatMonth(monthAt('2026-12-14', 15))).toBe('Noviembre 2026');
  expect(rangeOf('2027-03~31')).toEqual(['2027-02-28', '2027-03-30']);
  expect(formatRange('2026-12')).toBe(null);
  for (const bad of ['2026-12~01', '2026-12~32', '2026-12~5', '2026-12~', '2026-13~25']) {
    expect(monthSchema.safeParse(bad).success).toBe(false);
  }
});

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

test('the debts of an account follow the same month', () => {
  const debt = {
    id: 'd',
    kind: 'owe' as const,
    person: 'Ana',
    amount: 50,
    accountId: 'a',
    date: '2026-04-25',
    dueDate: null,
    note: '',
    payments: [{ id: 'p', amount: 20, accountId: 'a', date: '2026-05-25' }],
  };
  const list = [debt] as unknown as Parameters<typeof debtEntries>[0];
  expect(debtEntries(list, 'a', '2026-05~25').map(({ id }) => id)).toEqual(['d']);
  expect(debtEntries(list, 'a', '2026-06~25').map(({ id }) => id)).toEqual(['p']);
});
