import { test } from 'node:test';
import { eq } from 'drizzle-orm';
import { nextDate } from '~/entities/recurring/model/next-date';

import { expect, failure, newId, newUser } from './setup';

const { getDb } = await import('~/server/db/client');
const { recurring } = await import('~/server/db/schema');
const { recurringRepository } = await import('~/server/repositories/recurring');
const { transactionRepository } = await import('~/server/repositories/transactions');
const { accountRepository } = await import('~/server/repositories/accounts');
const { categoryRepository } = await import('~/server/repositories/categories');
const { pocketRepository } = await import('~/server/repositories/pockets');
const { bogotaToday } = await import('~/server/repositories/today');

test('finds the next date of each frequency', () => {
  const walk = (start: string, frequency: Parameters<typeof nextDate>[1], times: number) => {
    const dates = [start];
    while (dates.length <= times) dates.push(nextDate(start, frequency, dates.at(-1) as string));
    return dates.slice(1);
  };
  expect(walk('2026-12-28', 'weekly', 2)).toEqual(['2027-01-04', '2027-01-11']);
  expect(walk('2028-02-10', 'fortnight', 3)).toEqual(['2028-02-15', '2028-02-29', '2028-03-15']);
  expect(walk('2026-12-31', 'monthly', 3)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
  expect(walk('2028-02-29', 'yearly', 4)).toEqual([
    '2029-02-28',
    '2030-02-28',
    '2031-02-28',
    '2032-02-29',
  ]);
});

const rent = (user: Awaited<ReturnType<typeof newUser>>) => ({
  type: 'expense',
  amount: 10_000,
  accountId: user.bank,
  categoryId: user.category('Vivienda'),
  note: 'Arriendo',
  frequency: 'weekly',
  date: bogotaToday(),
  active: true,
});

/** As if the app had not been opened since then. */
const backdate = (id: string, days: number) =>
  getDb()
    .update(recurring)
    .set({ startDate: bogotaToday(-days), nextDate: bogotaToday(-days) })
    .where(eq(recurring.id, id));

test('records what is due, once, even with two phones at the same time', async () => {
  const user = await newUser();
  const id = newId();
  await recurringRepository.create(user.userId, { ...rent(user), id });
  expect(await user.balance(user.bank)).toBe(990_000);
  await recurringRepository.create(user.userId, { ...rent(user), id });
  expect(await user.balance(user.bank)).toBe(990_000);

  // Three weeks away: the one of today was already recorded.
  await backdate(id, 21);
  await Promise.allSettled([
    recurringRepository.run(user.userId),
    recurringRepository.run(user.userId),
  ]);
  await recurringRepository.run(user.userId);
  expect(await user.balance(user.bank)).toBe(960_000);
  expect((await recurringRepository.get(user.userId, id)).date).toBe(bogotaToday(7));

  // Deleting one of them does not bring it back.
  await transactionRepository.remove(user.userId, `${id}_${bogotaToday()}`);
  await recurringRepository.run(user.userId);
  expect(await user.balance(user.bank)).toBe(970_000);
});

test('does not record what was due while it was paused', async () => {
  const user = await newUser();
  const id = newId();
  await recurringRepository.create(user.userId, { ...rent(user), id, active: false });
  await backdate(id, 10);
  const { date } = await recurringRepository.get(user.userId, id);
  await recurringRepository.update(user.userId, id, { ...rent(user), date });
  expect(await user.balance(user.bank)).toBe(1_000_000);
  expect((await recurringRepository.get(user.userId, id)).date).toBe(bogotaToday(4));
});

test('shares a repeated income among the pockets', async () => {
  const user = await newUser();
  const pocket = newId();
  await pocketRepository.create(user.userId, {
    id: pocket,
    name: 'Ahorro',
    description: '',
    accountId: user.bank,
    goalAmount: null,
    deadline: null,
    autoAmount: null,
    autoDay: null,
    incomePercent: 10,
  });
  await recurringRepository.create(user.userId, {
    ...rent(user),
    id: newId(),
    type: 'income',
    amount: 500_000,
    categoryId: user.category('Salario'),
  });
  expect((await pocketRepository.get(user.userId, pocket)).balance).toBe(50_000);
});

test('protects its account and category, and rejects past dates', async () => {
  const user = await newUser();
  const input = { ...rent(user), accountId: user.cash, date: bogotaToday(5) };
  await recurringRepository.create(user.userId, { ...input, id: newId() });
  expect(await failure(accountRepository.remove(user.userId, user.cash))).toContain('No se puede');
  expect(await failure(categoryRepository.remove(user.userId, input.categoryId))).toContain(
    'No se puede',
  );
  expect(
    await failure(
      recurringRepository.create(user.userId, { ...input, id: newId(), date: bogotaToday(-2) }),
    ),
  ).toContain('desde hoy');
});
