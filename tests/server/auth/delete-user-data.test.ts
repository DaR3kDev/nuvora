import { test } from 'node:test';

import { withExpenses } from '../../support/database';
import { expect } from '../../support/expect';

const { getDb } = await import('~/server/db/client');
const schema = await import('~/server/db/schema');
const { deleteUserData } = await import('~/server/auth/delete-user-data');

test('deletes the data of one user and nothing else', async () => {
  const ana = await withExpenses();
  const luis = await withExpenses();
  await deleteUserData(ana.userId);
  const rows = await getDb().select().from(schema.transactions);
  expect(rows.some(({ userId }) => userId === ana.userId)).toBe(false);
  expect(rows.filter(({ userId }) => userId === luis.userId).length).toBe(3);
});
