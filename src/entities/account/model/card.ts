import { shiftMonth } from '~/shared/lib/date';

/** The day of a month, or its last one when it is shorter. */
export function dayIn(month: string, day: number) {
  const [year, number] = month.split('-').map(Number);
  const last = new Date(year, number, 0).getDate();
  return `${month}-${String(Math.min(day, last)).padStart(2, '0')}`;
}

/** The first `day` of a month that comes after `date`. */
export function nextDay(day: number, date: string) {
  const inMonth = dayIn(date.slice(0, 7), day);
  return inMonth > date ? inMonth : dayIn(shiftMonth(date.slice(0, 7), 1), day);
}

/** The last cutoff that already ended. What is bought on the day itself still counts in it. */
export function lastCutoff(cutoffDay: number, today: string) {
  const inMonth = dayIn(today.slice(0, 7), cutoffDay);
  return inMonth < today ? inMonth : dayIn(shiftMonth(today.slice(0, 7), -1), cutoffDay);
}

const monthNumber = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));

export type Purchase = { date: string; amount: number; installments: number };

/** The part of a purchase that the statements up to a cutoff have asked for. */
export function billedUpTo(
  { date, amount, installments }: Purchase,
  cutoffDay: number,
  cutoff: string,
) {
  // The first statement is the one that ends on the day of the purchase or after it.
  const late = date > dayIn(date.slice(0, 7), cutoffDay) ? 1 : 0;
  const statements = monthNumber(cutoff) - (monthNumber(date) + late) + 1;
  const count = Math.max(0, Math.min(installments, statements));
  // The last one takes what rounding leaves over.
  return count === installments ? amount : Math.floor(amount / installments) * count;
}

export type CardStatus = {
  /** What is left of the last statement. */
  toPay: number;
  paymentDate: string;
  /** What the next statement will ask for, with what is known today. */
  next: number;
  nextCutoff: string;
};

type Card = {
  cutoffDay: number;
  paymentDay: number /** Negative when it is owed. */;
  balance: number;
};

/**
 * What to pay and when, without interest. The debt that no statement has asked for yet can wait; the
 * rest is due, so what was paid is already discounted from it.
 */
export function cardStatus(card: Card, purchases: Purchase[], today: string): CardStatus {
  const { cutoffDay, paymentDay, balance } = card;
  const cutoff = lastCutoff(cutoffDay, today);
  const nextCutoff = nextDay(cutoffDay, cutoff);
  const debt = Math.max(0, -balance);
  const dueBy = (day: string) => {
    const waiting = purchases.reduce(
      (sum, purchase) => sum + purchase.amount - billedUpTo(purchase, cutoffDay, day),
      0,
    );
    return Math.max(0, debt - waiting);
  };
  const toPay = dueBy(cutoff);
  return {
    toPay,
    paymentDate: nextDay(paymentDay, cutoff),
    next: dueBy(nextCutoff) - toPay,
    nextCutoff,
  };
}
