import { test } from 'node:test';

import { newId, newUser } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { getDb } = await import('~/server/db/client');
const { quietDays, transactions } = await import('~/server/db/schema');
const { streakRepository } = await import('~/server/repositories/streak');
const { bogotaToday } = await import('~/server/rules/today');

test('counts the days with something written, and those without expenses', async () => {
  const { userId, spend } = await newUser();
  const today = bogotaToday();
  await spend(1, 'Mercado', bogotaToday(-2));
  await spend(1, 'Mercado', bogotaToday(-1));
  await spend(1, 'Mercado', bogotaToday(-1));
  expect(await streakRepository.get(userId, today)).toEqual({ days: 2, today: false });
  expect(await streakRepository.markQuiet(userId, { date: today })).toEqual({
    days: 3,
    today: true,
  });
  // Twice is the same as once, and it is only of who says it.
  expect((await streakRepository.markQuiet(userId, { date: today })).days).toBe(3);
  expect(await streakRepository.get((await newUser()).userId, today)).toEqual({
    days: 0,
    today: false,
  });
});

test('does not count what Nuvora wrote by itself or read from a file', async () => {
  const { userId, bank, category } = await newUser();
  const date = bogotaToday();
  const row = { userId, type: 'expense' as const, amount: 1, accountId: bank, date };
  const categoryId = category('Mercado');
  await getDb()
    .insert(transactions)
    .values([
      { ...row, categoryId, id: `${newId()}_${date}` },
      { ...row, categoryId, id: `import_${newId()}` },
    ]);
  expect((await streakRepository.get(userId, date)).days).toBe(0);
});

test('only marks the day that it is, in some part of the world', async () => {
  const { userId } = await newUser();
  const mark = (date: unknown) => failure(streakRepository.markQuiet(userId, { date }));
  expect(await mark(bogotaToday(-1))).toBe('no falló');
  for (const day of [-2, 2, 30]) expect(await mark(bogotaToday(day))).toContain('día de hoy');
  expect(await mark('ayer')).toContain('AAAA-MM-DD');
});

test('goes on counting past the days it reads at first', async () => {
  const { userId } = await newUser();
  const days = Array.from({ length: 75 }, (_, ago) => ({ userId, date: bogotaToday(-ago) }));
  await getDb().insert(quietDays).values(days);
  expect((await streakRepository.get(userId, bogotaToday())).days).toBe(75);
  expect((await streakRepository.get(userId, bogotaToday(1))).days).toBe(75);
  // Exactly as many as the first look reaches.
  expect((await streakRepository.get(userId, bogotaToday(-15))).days).toBe(60);
});
