import { and, asc, count, eq, gt, inArray } from 'drizzle-orm';
import { shareOf } from '~/shared/lib/percent';

import type { Tx } from '../db/client';
import { pocketMovements, pockets } from '../db/schema';
import { getAvailable, pocketBalance } from './balances';
import { bogotaToday } from './today';

type Income = { id: string; accountId: string; amount: number };

/** Movements already caused by an income. Makes the ids of the next ones unique. */
async function countMovements(tx: Tx, incomeId: string) {
  const [row] = await tx
    .select({ total: count() })
    .from(pocketMovements)
    .where(eq(pocketMovements.sourceTransactionId, incomeId));
  return row.total;
}

/**
 * Sends each active pocket of the account its share of an income. Never goes over the pocket's goal
 * or the money available. Shares are rounded down to whole pesos.
 */
export async function distributeIncome(tx: Tx, userId: string, income: Income) {
  // Asked for together, so they take one trip to the database.
  const [targets, revision, free] = await Promise.all([
    tx
      .select({
        id: pockets.id,
        goalAmount: pockets.goalAmount,
        incomePercent: pockets.incomePercent,
        balance: pocketBalance,
      })
      .from(pockets)
      .where(
        and(
          eq(pockets.userId, userId),
          eq(pockets.accountId, income.accountId),
          eq(pockets.status, 'active'),
          gt(pockets.incomePercent, 0),
        ),
      )
      .orderBy(asc(pockets.createdAt), asc(pockets.id)),
    countMovements(tx, income.id),
    getAvailable(tx, userId, income.accountId),
  ]);
  if (targets.length === 0) return;

  let available = free;
  const deposits: (typeof pocketMovements.$inferInsert)[] = [];
  for (const { id, goalAmount, incomePercent, balance } of targets) {
    const share = shareOf(income.amount, incomePercent);
    const missing = goalAmount === null ? share : goalAmount - balance;
    const amount = Math.min(share, missing, available);
    if (amount <= 0) continue;
    deposits.push({
      id: `income:${income.id}:${id}:${revision}`,
      userId,
      type: 'deposit',
      origin: 'income',
      amount,
      toPocketId: id,
      sourceTransactionId: income.id,
      date: bogotaToday(),
    });
    available -= amount;
  }
  if (deposits.length > 0) await tx.insert(pocketMovements).values(deposits);
}

/**
 * Takes back what an income put in pockets, because it was edited or deleted. If a pocket no longer
 * has the money, takes what is left. Returns whether the income was ever shared out.
 */
export async function reverseIncome(tx: Tx, userId: string, incomeId: string) {
  const movements = await tx
    .select()
    .from(pocketMovements)
    .where(
      and(eq(pocketMovements.userId, userId), eq(pocketMovements.sourceTransactionId, incomeId)),
    );
  if (movements.length === 0) return false;
  const given = new Map<string, number>();
  for (const { toPocketId, fromPocketId, amount } of movements) {
    if (toPocketId) given.set(toPocketId, (given.get(toPocketId) ?? 0) + amount);
    if (fromPocketId) given.set(fromPocketId, (given.get(fromPocketId) ?? 0) - amount);
  }

  const holders = await tx
    .select({ id: pockets.id, balance: pocketBalance })
    .from(pockets)
    .where(inArray(pockets.id, [...given.keys()]));
  const withdrawals: (typeof pocketMovements.$inferInsert)[] = [];
  for (const { id, balance } of holders) {
    const amount = Math.min(given.get(id) ?? 0, balance);
    if (amount <= 0) continue;
    withdrawals.push({
      id: `reversal:${incomeId}:${id}:${movements.length}`,
      userId,
      type: 'withdrawal',
      origin: 'reversal',
      amount,
      fromPocketId: id,
      sourceTransactionId: incomeId,
      date: bogotaToday(),
    });
  }
  if (withdrawals.length > 0) await tx.insert(pocketMovements).values(withdrawals);
  return true;
}
