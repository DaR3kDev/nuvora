import { test } from 'node:test';

import { expect, failure, newId, newUser } from './setup';

const { accountRepository } = await import('~/server/repositories/accounts');
const { debtRepository } = await import('~/server/repositories/debts');
const { pocketRepository } = await import('~/server/repositories/pockets');
const { recurringRepository } = await import('~/server/repositories/recurring');
const { transactionRepository } = await import('~/server/repositories/transactions');
const { transferRepository } = await import('~/server/repositories/transfers');
const { bogotaToday } = await import('~/server/rules/today');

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
    () =>
      pocketRepository.create(userId, {
        id: newId(),
        name: 'Viaje',
        description: '',
        accountId: cash,
        goalAmount: null,
        deadline: null,
        autoAmount: null,
        autoDay: null,
        incomePercent: 0,
      }),
  ];
  for (const attempt of attempts) expect(await failure(attempt())).toContain('archivada');
  expect(await balance(cash)).toBe(0);

  // Its history can still be corrected in what does not move money.
  await transactionRepository.update(userId, old.id, { ...old, note: 'Pan' });
});
