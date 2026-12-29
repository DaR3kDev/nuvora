import { test } from 'node:test';

import { debtEntries } from '~/entities/debt/model/debt';

import { newId, newUser } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { getDb } = await import('~/server/db/client');
const { debtPayments, debts } = await import('~/server/db/schema');
const { deleteUserData } = await import('~/server/auth/delete-user-data');
const { accountRepository } = await import('~/server/repositories/accounts');
const { debtRepository } = await import('~/server/repositories/debts');
const { exportMovements } = await import('~/server/reports/export');
const { getSummary } = await import('~/server/reports/summary');

const debt = (kind: 'owe' | 'lent', amount: number, accountId: string | null) => ({
  kind,
  person: 'Laura',
  amount,
  accountId,
  date: '2026-05-01',
  dueDate: null,
  note: '',
});
const pay = (amount: number, accountId: string | null) => ({
  amount,
  accountId,
  date: '2026-05-20',
});

test('moves the accounts without being an income or an expense', async () => {
  const { userId, bank, cash, balance } = await newUser();
  const [owed, lent, payment] = [newId(), newId(), newId()];
  await debtRepository.create(userId, { ...debt('owe', 500_000, bank), id: owed });
  await debtRepository.create(userId, { ...debt('owe', 500_000, bank), id: owed });
  expect(await balance(bank)).toBe(1_500_000);
  await debtRepository.create(userId, { ...debt('lent', 200_000, bank), id: lent });
  expect(await balance(bank)).toBe(1_300_000);

  await debtRepository.addPayment(userId, owed, { ...pay(100_000, bank), id: payment });
  await debtRepository.addPayment(userId, owed, { ...pay(100_000, bank), id: payment });
  await debtRepository.addPayment(userId, lent, { ...pay(50_000, cash), id: newId() });
  expect([await balance(bank), await balance(cash)]).toEqual([1_200_000, 50_000]);
  const { income, expense } = await getSummary(userId, '2026-05');
  expect([income, expense]).toEqual([0, 0]);

  const list = await debtRepository.list(userId);
  expect(list.find(({ id }) => id === owed)?.paid).toBe(100_000);
  const changes = debtEntries(list, bank, '2026-05').map(({ change }) => change);
  expect(changes.reduce((sum, change) => sum + change, 1_000_000)).toBe(await balance(bank));
  expect((await exportMovements(userId)).count).toBe(4);
  expect(await failure(accountRepository.remove(userId, cash))).toContain('No se puede eliminar');

  await debtRepository.removePayment(userId, owed, payment);
  expect(await balance(bank)).toBe(1_300_000);
  await debtRepository.remove(userId, owed);
  await debtRepository.remove(userId, lent);
  expect([await balance(bank), await balance(cash)]).toEqual([1_000_000, 0]);
});

test('never has more paid than what it was', async () => {
  const { userId, balance, cash } = await newUser();
  const [id, payment] = [newId(), newId()];
  await debtRepository.create(userId, { ...debt('lent', 100_000, null), id });
  await debtRepository.addPayment(userId, id, { ...pay(60_000, cash), id: payment });
  const second = debtRepository.addPayment(userId, id, { ...pay(40_001, cash), id: newId() });
  expect(await failure(second)).toContain('más que la deuda');
  expect(await balance(cash)).toBe(60_000);
  expect(await failure(debtRepository.update(userId, id, debt('lent', 50_000, null)))).toContain(
    'más que la deuda',
  );
  await debtRepository.updatePayment(userId, id, payment, pay(100_000, cash));
  expect(await balance(cash)).toBe(100_000);
});

test('belongs to one user', async () => {
  const [ana, luis] = [await newUser(), await newUser()];
  const id = newId();
  await debtRepository.create(ana.userId, { ...debt('owe', 1000, ana.bank), id });
  const notMine = 'ya no existe';
  expect(await failure(debtRepository.remove(luis.userId, id))).toContain(notMine);
  expect(
    await failure(debtRepository.addPayment(luis.userId, id, { ...pay(1, null), id: newId() })),
  ).toContain(notMine);
  expect(
    await failure(debtRepository.create(luis.userId, { ...debt('owe', 1, ana.bank), id: newId() })),
  ).toContain('una de tus cuentas');
  await debtRepository.addPayment(ana.userId, id, { ...pay(1000, ana.bank), id: newId() });
  await deleteUserData(ana.userId);
  expect((await getDb().select().from(debts)).some((row) => row.id === id)).toBe(false);
  expect((await getDb().select().from(debtPayments)).some((row) => row.debtId === id)).toBe(false);
});
