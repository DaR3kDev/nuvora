import { test } from 'node:test';
import { eq } from 'drizzle-orm';

import { shiftMonth } from '~/shared/lib/date';

import { newId, newPocket, newUser } from '../../support/database';
import { expect } from '../../support/expect';

const { getDb } = await import('~/server/db/client');
const { pockets } = await import('~/server/db/schema');
const { pocketRepository } = await import('~/server/repositories/pockets');
const { bogotaToday } = await import('~/server/rules/today');

const monthly = { autoAmount: 100_000, autoDay: 1 };
/** As if it had been saving since the first day of some months ago. */
const since = (id: string, months: number) =>
  getDb()
    .update(pockets)
    .set({ autoSince: `${shiftMonth(bogotaToday().slice(0, 7), -months)}-01` })
    .where(eq(pockets.id, id));
const balanceOf = async (userId: string, id: string) =>
  (await pocketRepository.get(userId, id)).balance;

test('makes each contribution once, even with two phones at the same time', async () => {
  const { userId, bank } = await newUser();
  const id = await newPocket(userId, bank, monthly);
  await since(id, 2);
  const run = () => pocketRepository.runSchedule(userId);
  // A local file lets only one write at a time, so the other can fail. It never repeats anything.
  await Promise.allSettled([run(), run()]);
  await run();
  expect(await run()).toEqual({ made: 0 });
  expect(await balanceOf(userId, id)).toBe(300_000);
});

test('stops at the goal, and does not start again when the money goes out', async () => {
  const { userId, bank } = await newUser();
  const id = await newPocket(userId, bank, { ...monthly, goalAmount: 150_000 });
  await since(id, 4);
  await pocketRepository.runSchedule(userId);
  expect(await balanceOf(userId, id)).toBe(150_000);
  const out = { type: 'withdrawal', fromPocketId: id, amount: 150_000, note: '' };
  await pocketRepository.move(userId, { ...out, id: newId() });
  await pocketRepository.runSchedule(userId);
  expect(await balanceOf(userId, id)).toBe(0);
});

test('never sets aside more than what the account has', async () => {
  const { userId, cash, bank, spend } = await newUser();
  const poor = await newPocket(userId, cash, monthly);
  await since(poor, 1);
  expect(await pocketRepository.runSchedule(userId)).toEqual({ made: 0 });

  const id = await newPocket(userId, bank, monthly);
  await since(id, 2);
  await spend(850_000, 'Vivienda', bogotaToday());
  // One hundred and fifty thousand are left: enough for one of the three.
  expect(await pocketRepository.runSchedule(userId)).toEqual({ made: 1 });
  expect(await balanceOf(userId, id)).toBe(100_000);
});

test('what went by while it was paused is not charged', async () => {
  const { userId, bank } = await newUser();
  const id = await newPocket(userId, bank, monthly);
  await since(id, 3);
  await pocketRepository.setStatus(userId, id, { status: 'paused' });
  expect(await pocketRepository.runSchedule(userId)).toEqual({ made: 0 });
  await pocketRepository.setStatus(userId, id, { status: 'active' });
  // Today can be the first day of the month, which is due.
  expect((await pocketRepository.runSchedule(userId)).made <= 1).toBe(true);
});
