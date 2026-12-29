import { test } from 'node:test';

import { pocketSchema } from '~/entities/pocket/model/pocket';
import { fromPocket, toInput } from '~/features/save-pocket/model/values';

import { expect } from '../support/expect';

test('a pocket goes to the form and comes back the same', () => {
  const pocket = {
    name: 'Viaje',
    description: 'A la costa',
    accountId: 'bank',
    goalAmount: 500_000,
    deadline: '2027-06-30',
    autoAmount: 50_000,
    autoDay: 15,
    incomePercent: 12.5,
  };
  const saved = { ...pocket, id: 'p', status: 'active', accountName: 'Banco', balance: 0 } as const;
  expect(pocketSchema.parse(toInput(fromPocket(saved, [])))).toEqual(pocket);
});

test('what is left empty is without it, and what is not a number is rejected', () => {
  const empty = { ...fromPocket(undefined, []), name: 'Viaje', accountId: 'bank' };
  const { goalAmount, deadline, autoAmount, autoDay, incomePercent } = toInput(empty);
  expect([goalAmount, deadline, autoAmount, autoDay, incomePercent]).toEqual([
    null,
    null,
    null,
    null,
    0,
  ]);
  expect(pocketSchema.safeParse(toInput({ ...empty, incomePercent: 'diez' })).success).toBe(false);
});
