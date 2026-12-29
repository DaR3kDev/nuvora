import { test } from 'node:test';

import { newId, newPocket, newUser } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { accountRepository } = await import('~/server/repositories/accounts');
const { debtRepository } = await import('~/server/repositories/debts');
const { recurringRepository } = await import('~/server/repositories/recurring');
const { transactionRepository } = await import('~/server/repositories/transactions');
const { transferRepository } = await import('~/server/repositories/transfers');
const { bogotaToday } = await import('~/server/rules/today');

test('a card keeps its limit and days, and other accounts have none', async () => {
  const { userId, bank, category } = await newUser();
  const id = newId();
  const input = { name: 'Visa', type: 'card', initialBalance: 0, creditLimit: 2_000_000 };
  const card = { ...input, cutoffDay: 15, paymentDay: 5 };
  await accountRepository.create(userId, { ...card, id });
  await transactionRepository.create(userId, {
    id: newId(),
    type: 'expense',
    amount: 300_000,
    accountId: id,
    categoryId: category('Mercado'),
    date: '2026-01-10',
    note: '',
    installments: 1,
  });
  expect((await accountRepository.cardStatus(userId, id)).status?.toPay).toBe(300_000);
  await transferRepository.create(userId, {
    id: newId(),
    amount: 100_000,
    fromAccountId: bank,
    toAccountId: id,
    date: '2026-01-20',
    note: '',
  });
  expect((await accountRepository.cardStatus(userId, id)).status?.toPay).toBe(200_000);

  // An older version of the app does not know about them: saving with it does not erase them.
  await accountRepository.update(userId, id, { name: 'Visa', type: 'card', initialBalance: 0 });
  expect((await accountRepository.get(userId, id)).creditLimit).toBe(2_000_000);
  expect(
    await failure(accountRepository.update(userId, id, { ...card, cutoffDay: null })),
  ).toContain('los dos días');
  await accountRepository.update(userId, id, { ...card, type: 'bank' });
  expect((await accountRepository.get(userId, id)).creditLimit).toBe(null);
  expect((await accountRepository.cardStatus(userId, id)).status).toBe(null);
});

test('only archives an account with nothing pending', async () => {
  const [ana, luis] = [await newUser(), await newUser()];
  const set = (id: string, archived = true) =>
    failure(accountRepository.setArchived(ana.userId, id, { archived }));
  expect(await set(ana.bank)).toContain('debe quedar en');
  expect(await set(luis.cash)).toContain('ya no existe');
  expect(await set(ana.cash)).toBe('no falló');
  expect((await accountRepository.get(ana.userId, ana.cash)).archived).toBe(true);
  expect(await set(ana.cash, false)).toBe('no falló');
});

test('nothing new goes into an archived account, where nobody would see it', async () => {
  const { userId, bank, cash, category, balance } = await newUser();
  const movement = {
    type: 'expense',
    amount: 100,
    categoryId: category('Mercado'),
    note: '',
    date: bogotaToday(),
  };
  const old = { ...movement, id: newId(), accountId: cash };
  const income = { ...old, id: newId(), type: 'income', categoryId: category('Salario') };
  await transactionRepository.create(userId, old);
  await transactionRepository.create(userId, income);
  const rule = { ...movement, id: newId(), accountId: cash, frequency: 'monthly', active: false };
  await recurringRepository.create(userId, rule);
  await accountRepository.setArchived(userId, cash, { archived: true });

  const debt = { kind: 'owe', person: 'Ana', amount: 100, date: bogotaToday(), dueDate: null };
  const attempts = [
    () => transactionRepository.create(userId, { ...old, id: newId() }),
    () =>
      transferRepository.create(userId, {
        id: newId(),
        fromAccountId: bank,
        toAccountId: cash,
        amount: 100,
        note: '',
        date: bogotaToday(),
      }),
    () => debtRepository.create(userId, { ...debt, id: newId(), accountId: cash, note: '' }),
    () => recurringRepository.update(userId, rule.id, { ...rule, active: true }),
    () => newPocket(userId, cash),
  ];
  for (const attempt of attempts) expect(await failure(attempt())).toContain('archivada');
  expect(await balance(cash)).toBe(0);

  // Its history can still be corrected in what does not move money.
  await transactionRepository.update(userId, old.id, { ...old, note: 'Pan' });
});
