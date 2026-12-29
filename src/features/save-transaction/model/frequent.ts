import type { Transaction } from '~/entities/transaction';

/** On how many days something has to repeat to be a habit. */
const TIMES = 3;
const SHOWN = 4;

export type Frequent = Pick<
  Transaction,
  'amount' | 'categoryId' | 'accountId' | 'note' | 'categoryName'
>;

/**
 * What is paid again and again for the same value, like the bus. The most repeated goes first, and
 * the latest when they are even. `movements` go from the newest, as the server sends them.
 */
export function frequentExpenses(movements: Transaction[]): Frequent[] {
  const found = new Map<string, { one: Transaction; days: Set<string> }>();
  for (const one of movements) {
    const { id, type, date, amount, categoryId, accountId, note, installments = 1 } = one;
    // Something that repeats by itself does not have to be written.
    if (type !== 'expense' || installments > 1 || id.endsWith(`_${date}`)) continue;
    const key = JSON.stringify([amount, categoryId, accountId, note.toLowerCase()]);
    const same = found.get(key) ?? { one, days: new Set() };
    same.days.add(date);
    found.set(key, same);
  }
  return [...found.values()]
    .filter(({ days }) => days.size >= TIMES)
    .sort((a, b) => b.days.size - a.days.size)
    .slice(0, SHOWN)
    .map(({ one: { amount, categoryId, accountId, note, categoryName } }) => ({
      amount,
      categoryId,
      accountId,
      note,
      categoryName,
    }));
}
