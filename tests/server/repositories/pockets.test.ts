import { test } from 'node:test';

import { newId, newPocket, newUser } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { pocketRepository } = await import('~/server/repositories/pockets');
const { transactionRepository } = await import('~/server/repositories/transactions');

test('shares an expense corrected to an income among the pockets', async () => {
  const { userId, bank, category } = await newUser();
  const pocket = await newPocket(userId, bank, { incomePercent: 10 });
  const saved = async () => (await pocketRepository.get(userId, pocket)).balance;
  const id = newId();
  const expense = {
    type: 'expense',
    amount: 500000,
    accountId: bank,
    categoryId: category('Mercado'),
    date: '2026-05-10',
    note: '',
  };
  const income = { ...expense, type: 'income', categoryId: category('Salario') };
  await transactionRepository.create(userId, { ...expense, id });
  await transactionRepository.update(userId, id, income);
  expect(await saved()).toBe(50000);
  await transactionRepository.update(userId, id, expense);
  expect(await saved()).toBe(0);
  await transactionRepository.update(userId, id, income);
  expect(await saved()).toBe(50000);
});

test('moves money only if it is there, and only inside the same account', async () => {
  const { userId, bank, cash } = await newUser();
  const [trip, home] = [
    await newPocket(userId, bank),
    await newPocket(userId, bank, { name: 'Casa' }),
  ];
  const elsewhere = await newPocket(userId, cash, { name: 'Aparte' });
  const move = (movement: object) =>
    failure(pocketRepository.move(userId, { id: newId(), note: '', ...movement }));
  expect(await move({ type: 'deposit', toPocketId: trip, amount: 1_000_001 })).toContain(
    'disponibles',
  );
  expect(await move({ type: 'deposit', toPocketId: trip, amount: 1_000_000 })).toBe('no falló');
  expect(await move({ type: 'withdrawal', fromPocketId: trip, amount: 1_000_001 })).toContain(
    'solo tiene',
  );
  const from = { type: 'transfer', fromPocketId: trip, amount: 400_000 };
  expect(await move({ ...from, toPocketId: elsewhere })).toContain('misma cuenta');
  expect(await move({ ...from, toPocketId: trip })).toContain('distintas');
  expect(await move({ ...from, toPocketId: home })).toBe('no falló');
  const balances = (await pocketRepository.list(userId)).map(({ name, balance }) => [
    name,
    balance,
  ]);
  expect(balances).toEqual([
    ['Ahorro', 600_000],
    ['Aparte', 0],
    ['Casa', 400_000],
  ]);
  expect(
    (await pocketRepository.listMovements(userId, home)).map(({ fromName }) => fromName),
  ).toEqual(['Ahorro']);
});

test('one that held money keeps its history', async () => {
  const { userId, bank } = await newUser();
  const id = await newPocket(userId, bank);
  const movement = { amount: 500, note: '' };
  await pocketRepository.move(userId, {
    ...movement,
    id: newId(),
    type: 'deposit',
    toPocketId: id,
  });
  expect(await failure(pocketRepository.setStatus(userId, id, { status: 'archived' }))).toContain(
    'Retira',
  );
  await pocketRepository.move(userId, {
    ...movement,
    id: newId(),
    type: 'withdrawal',
    fromPocketId: id,
  });
  expect(await failure(pocketRepository.remove(userId, id))).toContain('historial');
  await pocketRepository.setStatus(userId, id, { status: 'archived' });
});

test('the pockets of an account never share more than all of an income', async () => {
  const { userId, bank } = await newUser();
  await newPocket(userId, bank, { incomePercent: 60.5 });
  expect(await failure(newPocket(userId, bank, { incomePercent: 39.51 }))).toContain('39,5 %');
  expect(await failure(newPocket(userId, bank, { incomePercent: 39.5 }))).toBe('no falló');
});
