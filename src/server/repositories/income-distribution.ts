import { and, asc, count, eq, gt } from 'drizzle-orm';

import type { Tx } from '../db/client';
import { pocketMovements, pockets } from '../db/schema';
import { getAvailable, getPocketBalance } from './balances';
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
  const targets = await tx
    .select()
    .from(pockets)
    .where(
      and(
        eq(pockets.userId, userId),
        eq(pockets.accountId, income.accountId),
        eq(pockets.status, 'active'),
        gt(pockets.incomePercent, 0),
      ),
    )
    .orderBy(asc(pockets.createdAt), asc(pockets.id));
  if (targets.length === 0) return;

  const revision = await countMovements(tx, income.id);
  let available = await getAvailable(tx, userId, income.accountId);
  for (const pocket of targets) {
    // Integer arithmetic: a remainder taken first avoids a fractional or oversized product.
    const share =
      Math.trunc(income.amount / 100) * pocket.incomePercent +
      Math.trunc(((income.amount % 100) * pocket.incomePercent) / 100);
    const missing =
      pocket.goalAmount === null
        ? share
        : pocket.goalAmount - (await getPocketBalance(tx, pocket.id));
    const amount = Math.min(share, missing, available);
    if (amount <= 0) continue;
    await tx.insert(pocketMovements).values({
      id: `income:${income.id}:${pocket.id}:${revision}`,
      userId,
      type: 'deposit',
      origin: 'income',
      amount,
      toPocketId: pocket.id,
      sourceTransactionId: income.id,
      date: bogotaToday(),
    });
    available -= amount;
  }
}

/**
 * Takes back what an income put in pockets, because it was edited or deleted. If a pocket no longer
 * has the money, takes what is left. Returns whether there was anything to take back.
 */
export async function reverseIncome(tx: Tx, userId: string, incomeId: string) {
  const movements = await tx
    .select()
    .from(pocketMovements)
    .where(
      and(eq(pocketMovements.userId, userId), eq(pocketMovements.sourceTransactionId, incomeId)),
    );
  const given = new Map<string, number>();
  for (const { toPocketId, fromPocketId, amount } of movements) {
    if (toPocketId) given.set(toPocketId, (given.get(toPocketId) ?? 0) + amount);
    if (fromPocketId) given.set(fromPocketId, (given.get(fromPocketId) ?? 0) - amount);
  }

  let reversed = false;
  for (const [pocketId, net] of given) {
    if (net <= 0) continue;
    reversed = true;
    const amount = Math.min(net, await getPocketBalance(tx, pocketId));
    if (amount <= 0) continue;
    await tx.insert(pocketMovements).values({
      id: `reversal:${incomeId}:${pocketId}:${movements.length}`,
      userId,
      type: 'withdrawal',
      origin: 'reversal',
      amount,
      fromPocketId: pocketId,
      sourceTransactionId: incomeId,
      date: bogotaToday(),
    });
  }
  return reversed;
}
