import { test } from 'node:test';

import {
  formatPercent,
  parsePercent,
  percentSchema,
  shareOf,
  sumPercents,
} from '~/shared/lib/percent';

import { expect } from '../support/expect';

test('reads a percentage however it is written', () => {
  expect(['12,5', ' 12.5 ', '100', '7,', ''].map(parsePercent)).toEqual([12.5, 12.5, 100, 7, 0]);
  for (const wrong of ['doce', '12%', '1.234', '-3', '1000']) {
    expect(Number.isNaN(parsePercent(wrong))).toBe(true);
  }
  expect(formatPercent(33.33)).toBe('33,33');
});

test('adds up decimals without losing any', () => {
  expect(sumPercents([33.33, 33.33, 33.34])).toBe(100);
  expect(sumPercents([0.1, 0.2])).toBe(0.3);
});

test('gives whole pesos, and exact ones with the largest amounts', () => {
  expect(shareOf(1_000_000, 12.5)).toBe(125_000);
  expect(shareOf(99, 50)).toBe(49);
  expect(shareOf(999_999_999_999, 33.33)).toBe(333_299_999_999);
  expect(shareOf(999_999_999_999, 100)).toBe(999_999_999_999);
});

test('accepts two decimals, and nothing out of its limits', () => {
  const accepts = (min: number, value: unknown) => percentSchema(min).safeParse(value).success;
  expect([0, 0.01, 33.33, 100].every((value) => accepts(0, value))).toBe(true);
  expect([-1, 100.01, 33.333, Number.NaN, '5'].some((value) => accepts(0, value))).toBe(false);
  expect(accepts(1, 0)).toBe(false);
});
