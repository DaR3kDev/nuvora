import { test } from 'node:test';

import { withExpenses } from '../../support/database';
import { expect } from '../../support/expect';

const { getHistory } = await import('~/server/reports/history');

test('adds up each month', async () => {
  const { userId } = await withExpenses();
  const { months, categories } = await getHistory(userId, '2026-05');
  expect(months.map(({ expense }) => expense)).toEqual([0, 0, 0, 20_000, 35_000, 5_000]);
  expect(categories.find(({ name }) => name === 'Mercado')?.totals).toEqual([
    0, 0, 0, 0, 35_000, 5_000,
  ]);
});
