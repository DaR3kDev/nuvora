import { test } from 'node:test';

import { pocketMovementSchema } from '~/entities/pocket/model/movement';
import { goalPercent, type Pocket, pocketSchema } from '~/entities/pocket/model/pocket';
import { byBalance, TONE_COUNT, toneAt, toneOf } from '~/entities/pocket/model/tones';

import { expect } from '../support/expect';

const pocket = {
  name: 'Viaje',
  description: '',
  accountId: 'a',
  goalAmount: null,
  deadline: null,
  autoAmount: null,
  autoDay: null,
  incomePercent: 0,
};
const problem = (changes: object) =>
  pocketSchema.safeParse({ ...pocket, ...changes }).error?.issues[0].path[0];

test('a monthly contribution has its amount and its day', () => {
  expect(problem({})).toBe(undefined);
  expect(problem({ autoAmount: 10 })).toBe('autoDay');
  expect(problem({ autoDay: 5 })).toBe('autoAmount');
  // February does not have it.
  expect(problem({ autoAmount: 10, autoDay: 29 })).toBe('autoDay');
  expect(problem({ deadline: '2026-02-30' })).toBe('deadline');
});

test('only a complete goal is at 100', () => {
  expect([goalPercent(999, 1000), goalPercent(1000, 1000), goalPercent(5000, 1000)]).toEqual([
    99, 100, 100,
  ]);
});

test('moves money with the pockets that each movement needs', () => {
  const accepts = (movement: object) =>
    pocketMovementSchema.safeParse({ amount: 1, note: '', ...movement }).success;
  expect(accepts({ type: 'deposit', toPocketId: 'a' })).toBe(true);
  expect(accepts({ type: 'deposit', fromPocketId: 'a' })).toBe(false);
  expect(accepts({ type: 'transfer', fromPocketId: 'a' })).toBe(false);
  expect(accepts({ type: 'gift', toPocketId: 'a' })).toBe(false);
});

test('each pocket has the same tone everywhere, without the archived ones', () => {
  const pockets = [
    { id: 'small', balance: 1, status: 'active' },
    { id: 'old', balance: 100, status: 'archived' },
    { id: 'big', balance: 50, status: 'paused' },
  ] as Pocket[];
  expect(byBalance(pockets).map(({ id }) => id)).toEqual(['big', 'small']);
  expect(toneOf('small', pockets)).toBe(toneAt(1));
  expect(toneAt(99)).toBe(toneAt(TONE_COUNT - 1));
});
