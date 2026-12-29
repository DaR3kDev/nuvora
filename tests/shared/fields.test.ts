import { test } from 'node:test';

import { amountSchema, daySchema, nameSchema, noteSchema } from '~/shared/lib/fields';
import { MAX_AMOUNT } from '~/shared/lib/money';

import { expect } from '../support/expect';

const accepts = (schema: { safeParse: (value: unknown) => { success: boolean } }, value: unknown) =>
  schema.safeParse(value).success;

test('an amount is in whole pesos, and more than zero', () => {
  expect([1, MAX_AMOUNT].every((value) => accepts(amountSchema, value))).toBe(true);
  const wrong = [0, -5, 1.5, MAX_AMOUNT + 1, '100', null, Number.POSITIVE_INFINITY];
  expect(wrong.some((value) => accepts(amountSchema, value))).toBe(false);
});

test('a day exists in the calendar', () => {
  expect(['2028-02-29', '2026-12-31'].every((day) => accepts(daySchema, day))).toBe(true);
  const wrong = ['2026-02-29', '2026-13-01', '2026-1-1', '1999-01-01', "2026-01-01' OR 1", ''];
  expect(wrong.some((day) => accepts(daySchema, day))).toBe(false);
});

test('a name has something, and texts have an end', () => {
  expect(nameSchema('Falta').parse('  Banco ')).toBe('Banco');
  expect(accepts(nameSchema('Falta'), '   ')).toBe(false);
  expect(accepts(nameSchema('Falta', 5), 'a'.repeat(6))).toBe(false);
  expect(accepts(noteSchema, 'a'.repeat(121))).toBe(false);
});
