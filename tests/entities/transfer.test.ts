import { test } from 'node:test';

import { transferSchema } from '~/entities/transfer/model/transfer';

import { expect } from '../support/expect';

test('goes from one account to another', () => {
  const transfer = { amount: 1, fromAccountId: 'a', toAccountId: 'b', date: '2026-05-01' };
  expect(transferSchema.parse(transfer).note).toBe('');
  const same = transferSchema.safeParse({ ...transfer, toAccountId: 'a' });
  expect(same.error?.issues[0].path).toEqual(['toAccountId']);
});
