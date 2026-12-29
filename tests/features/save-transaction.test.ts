import { test } from 'node:test';

import type { Transaction } from '~/entities/transaction/model/transaction';
import { frequentExpenses } from '~/features/save-transaction/model/frequent';

import { expect } from '../support/expect';

const one = (day: number, changes: Partial<Transaction> = {}) =>
  ({
    id: crypto.randomUUID(),
    type: 'expense',
    amount: 2_950,
    accountId: 'cash',
    categoryId: 'transport',
    note: 'Bus',
    date: `2026-12-${String(day).padStart(2, '0')}`,
    installments: 1,
    accountName: 'Efectivo',
    categoryName: 'Transporte',
    categoryIcon: 'transport',
    ...changes,
  }) as Transaction;
const days = (changes?: Partial<Transaction>, ...list: number[]) =>
  list.map((day) => one(day, changes));

test('offers what was paid for the same on three different days', () => {
  expect(frequentExpenses(days({}, 3, 2, 1))).toEqual([
    {
      amount: 2_950,
      accountId: 'cash',
      categoryId: 'transport',
      note: 'Bus',
      categoryName: 'Transporte',
    },
  ]);
  expect(frequentExpenses(days({}, 3, 2))).toEqual([]);
  // The way there and back is still one day.
  expect(frequentExpenses(days({}, 3, 3, 3, 2))).toEqual([]);
  expect(frequentExpenses([...days({ note: 'bus' }, 3), ...days({}, 2, 1)]).length).toBe(1);
});

test('leaves out incomes, purchases in installments and what repeats by itself', () => {
  expect(frequentExpenses(days({ type: 'income' }, 3, 2, 1))).toEqual([]);
  expect(frequentExpenses(days({ installments: 3 }, 3, 2, 1))).toEqual([]);
  const repeated = [1, 2, 3].map((day) => one(day, { id: `regla_2026-12-0${day}` }));
  expect(frequentExpenses(repeated)).toEqual([]);
});

test('puts the most repeated first, and never more than four', () => {
  const many = [1, 2, 3, 4, 5].flatMap((amount) => days({ amount }, 5, 4, 3));
  const found = frequentExpenses([...many, ...days({ amount: 9 }, 9, 8, 7, 6)]);
  expect(found.map(({ amount }) => amount)).toEqual([9, 1, 2, 3]);
});
