import { test } from 'node:test';

import { formSchema, fromAccount } from '~/features/save-account/model/form-schema';

import { expect } from '../support/expect';

const form = { ...fromAccount(), name: 'Banco' };

test('reads the sign of the money apart from it', () => {
  const read = (initialBalance: number, sign: 'positive' | 'negative') =>
    formSchema.parse({ ...form, initialBalance, sign }).initialBalance;
  expect([read(500, 'positive'), read(500, 'negative')]).toEqual([500, -500]);
  // Never -0.
  expect(Object.is(read(0, 'negative'), 0)).toBe(true);
});

test('what is left empty in a card is without it', () => {
  const card = { ...form, type: 'card' as const };
  const { creditLimit, cutoffDay, paymentDay } = formSchema.parse(card);
  expect([creditLimit, cutoffDay, paymentDay]).toEqual([null, null, null]);
  expect(formSchema.parse({ ...card, cutoffDay: '15', paymentDay: '2' }).cutoffDay).toBe(15);
  expect(formSchema.safeParse({ ...card, cutoffDay: '15' }).success).toBe(false);
  expect(formSchema.safeParse({ ...card, cutoffDay: 'x', paymentDay: '2' }).success).toBe(false);
});
