import { test } from 'node:test';

import { debtEntries } from '~/entities/debt/model/debt';

import { expect } from '../support/expect';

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
