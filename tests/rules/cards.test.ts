import { test } from 'node:test';

import { billedUpTo, cardStatus, dayIn, lastCutoff } from '~/entities/account/model/card';

import { expect } from '../support/expect';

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
