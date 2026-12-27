import { test } from 'node:test';

import { expect, failure, newId, newUser } from './setup';

const { transferRepository } = await import('~/server/repositories/transfers');
const { pocketRepository } = await import('~/server/repositories/pockets');
const { accountRepository } = await import('~/server/repositories/accounts');
const { getSummary } = await import('~/server/repositories/summary');

const base = { date: '2026-05-10', note: '' };

test('moves money without counting it as income or expense', async () => {
  const { userId, bank, cash, balance } = await newUser();
  const transfer = {
    ...base,
    id: newId(),
    amount: 300_000,
    fromAccountId: bank,
    toAccountId: cash,
  };
  await transferRepository.create(userId, transfer);
  await transferRepository.create(userId, transfer);
  expect([await balance(bank), await balance(cash)]).toEqual([700_000, 300_000]);
  const summary = await getSummary(userId, '2026-05');
  expect([summary.balance, summary.income, summary.expense]).toEqual([1_000_000, 0, 0]);

  const { id, ...input } = transfer;
  await transferRepository.update(userId, id, { ...input, amount: 50_000 });
  expect([await balance(bank), await balance(cash)]).toEqual([950_000, 50_000]);
  expect(await failure(accountRepository.remove(userId, cash))).toContain('No se puede eliminar');
  await transferRepository.remove(userId, id);
  expect([await balance(bank), await balance(cash)]).toEqual([1_000_000, 0]);
});

test('never takes what a pocket holds', async () => {
  const { userId, bank, cash, balance } = await newUser();
  const pocket = newId();
  await pocketRepository.create(userId, {
    id: pocket,
    name: 'Moto',
    description: '',
    accountId: bank,
    goalAmount: null,
    deadline: null,
    autoAmount: null,
    autoDay: null,
    incomePercent: 0,
  });
  await pocketRepository.move(userId, {
    id: newId(),
    type: 'deposit',
    amount: 800_000,
    toPocketId: pocket,
    note: '',
  });
  const send = (amount: number) =>
    transferRepository.create(userId, {
      ...base,
      id: newId(),
      amount,
      fromAccountId: bank,
      toAccountId: cash,
    });
  expect(await failure(send(200_001))).toContain('fuera de las cajitas');
  expect(await balance(bank)).toBe(1_000_000);
  await send(200_000);
  expect(await balance(bank)).toBe(800_000);
});

test('rejects the same account and those of someone else', async () => {
  const ana = await newUser();
  const luis = await newUser();
  const send = (from: string, to: string) =>
    failure(
      transferRepository.create(ana.userId, {
        ...base,
        id: newId(),
        amount: 1000,
        fromAccountId: from,
        toAccountId: to,
      }),
    );
  expect(await send(ana.bank, ana.bank)).toBe('Elige dos cuentas distintas.');
  expect(await send(ana.bank, luis.bank)).toBe('Elige dos cuentas tuyas.');
  expect(await send(luis.bank, ana.bank)).toBe('Elige dos cuentas tuyas.');
});
