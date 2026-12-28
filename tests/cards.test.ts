import { test } from 'node:test';

import { billedUpTo, cardStatus, dayIn, lastCutoff } from '~/entities/account/model/card';

import { expect, failure, newId, newUser } from './setup';

const { accountRepository } = await import('~/server/repositories/accounts');
const { transactionRepository } = await import('~/server/repositories/transactions');
const { transferRepository } = await import('~/server/repositories/transfers');

const card = { cutoffDay: 15, paymentDay: 5 };
const buy = (date: string, amount: number, installments = 1) => ({ date, amount, installments });

test('keeps the days that short months do not have', () => {
  expect(dayIn('2026-02', 31)).toBe('2026-02-28');
  expect(lastCutoff(31, '2026-03-01')).toBe('2026-02-28');
  expect(lastCutoff(15, '2026-03-15')).toBe('2026-02-15');
  expect(lastCutoff(15, '2026-03-16')).toBe('2026-03-15');
});

test('asks for one installment in each statement, and never more than the purchase', () => {
  const purchase = buy('2026-01-10', 100_000, 3);
  const billed = ['2025-12-15', '2026-01-15', '2026-02-15', '2026-03-15', '2026-09-15'].map((day) =>
    billedUpTo(purchase, 15, day),
  );
  expect(billed).toEqual([0, 33_333, 66_666, 100_000, 100_000]);
  // After the cutoff, it waits for the next one.
  expect(billedUpTo(buy('2026-01-16', 9_000), 15, '2026-01-15')).toBe(0);
  expect(billedUpTo(buy('2026-01-15', 9_000), 15, '2026-01-15')).toBe(9_000);
});

test('says what is left to pay of the last statement', () => {
  const purchases = [buy('2026-01-10', 90_000, 3), buy('2026-01-20', 50_000)];
  const on = (balance: number) => cardStatus({ ...card, balance }, purchases, '2026-01-25');
  expect(on(-140_000)).toEqual({
    toPay: 30_000,
    paymentDate: '2026-02-05',
    next: 80_000,
    nextCutoff: '2026-02-15',
  });
  // Paying a part, all of it, and ahead of time.
  expect(on(-120_000).toPay).toBe(10_000);
  expect(on(-110_000).toPay).toBe(0);
  expect([on(-60_000).toPay, on(-60_000).next]).toEqual([0, 30_000]);
  // A debt from before using the app is already due.
  expect(on(-340_000).toPay).toBe(230_000);
});

test('a card keeps its limit and days, and other accounts have none', async () => {
  const { userId, bank, category } = await newUser();
  const id = newId();
  const input = { name: 'Visa', type: 'card', initialBalance: 0, creditLimit: 2_000_000, ...card };
  await accountRepository.create(userId, { ...input, id });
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
    await failure(accountRepository.update(userId, id, { ...input, cutoffDay: null })),
  ).toContain('los dos días');
  await accountRepository.update(userId, id, { ...input, type: 'bank' });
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
