import { test } from 'node:test';

import {
  importSchema,
  MAX_IMPORTED,
  transactionSchema,
  undoSchema,
} from '~/entities/transaction/model/transaction';

import { expect } from '../support/expect';

const movement = {
  type: 'expense',
  amount: 1,
  categoryId: 'c',
  accountId: 'a',
  date: '2026-05-01',
  note: '',
};

test('leaves out what is not of a movement', () => {
  const parsed = transactionSchema.parse({ ...movement, userId: 'otra', createdAt: 0 });
  expect(parsed).toEqual(movement);
  expect(transactionSchema.safeParse({ ...movement, installments: 49 }).success).toBe(false);
});

test('imports some at a time, and only takes back what was imported', () => {
  const rows = (length: number) => ({
    rows: Array.from({ length }, () => ({ ...movement, copy: 0 })),
  });
  const accepts = (length: number) => importSchema.safeParse(rows(length)).success;
  expect([accepts(0), accepts(MAX_IMPORTED), accepts(MAX_IMPORTED + 1)]).toEqual([
    false,
    true,
    false,
  ]);
  expect(undoSchema.safeParse({ ids: [crypto.randomUUID()] }).success).toBe(false);
});
