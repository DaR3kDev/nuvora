import { test } from 'node:test';

import { readMoney } from '~/shared/lib/money';

import { expect } from '../support/expect';

test('reads a pasted amount without its cents', () => {
  expect(readMoney('$ 35.000,00')).toBe(35000);
  expect(readMoney('$ 1.20')).toBe(120);
  expect(readMoney('$ 1.200')).toBe(1200);
  expect(readMoney('1,200')).toBe(1200);
  expect(readMoney('')).toBe(0);
});
