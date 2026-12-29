import { test } from 'node:test';

import { withExpenses } from '../../support/database';
import { expect } from '../../support/expect';

const { exportMovements } = await import('~/server/reports/export');

test('exports text that no spreadsheet runs as a formula', async () => {
  const { userId } = await withExpenses();
  const { count, csv } = await exportMovements(userId);
  expect(count).toBe(3);
  expect(csv).toContain('2026-05-01;Gasto;5000;Banco;;Mercado;;;"\'=1+1;""x"""');
});
