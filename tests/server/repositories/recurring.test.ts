import { test } from 'node:test';
import { eq } from 'drizzle-orm';

import { newId, newPocket, newUser } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { getDb } = await import('~/server/db/client');
const { recurring } = await import('~/server/db/schema');
const { recurringRepository } = await import('~/server/repositories/recurring');
const { transactionRepository } = await import('~/server/repositories/transactions');
const { accountRepository } = await import('~/server/repositories/accounts');
const { categoryRepository } = await import('~/server/repositories/categories');
const { pocketRepository } = await import('~/server/repositories/pockets');
const { bogotaToday } = await import('~/server/rules/today');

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
  const pocket = await newPocket(user.userId, user.bank, { incomePercent: 10 });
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
