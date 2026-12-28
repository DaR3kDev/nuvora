import { and, asc, eq, inArray, isNotNull } from 'drizzle-orm';
import { shiftMonth } from '~/shared/lib/date';

import { type Db, getDb, type Tx } from '../db/client';
import { pocketMovements, pockets } from '../db/schema';
import { getAllAvailable, pocketBalance } from './balances';
import { bogotaToday } from './today';

/** Id of a monthly contribution. Each pocket makes one a month at most. */
const scheduleId = (pocketId: string, month: string) => `schedule:${pocketId}:${month}`;

/** The pockets with contributions to make up to `today`, and the months of each one. */
async function findDue(db: Db | Tx, userId: string, today: string) {
  const scheduled = await db
    .select({
      id: pockets.id,
      accountId: pockets.accountId,
      goalAmount: pockets.goalAmount,
      autoAmount: pockets.autoAmount,
      autoDay: pockets.autoDay,
      autoSince: pockets.autoSince,
      balance: pocketBalance,
    })
    .from(pockets)
    .where(
      and(eq(pockets.userId, userId), eq(pockets.status, 'active'), isNotNull(pockets.autoAmount)),
    )
    .orderBy(asc(pockets.createdAt), asc(pockets.id));

  const due = scheduled.flatMap(({ autoAmount, autoDay, autoSince, ...pocket }) => {
    if (!autoAmount || !autoDay || !autoSince) return [];
    const months: string[] = [];
    for (let m = autoSince.slice(0, 7); m <= today.slice(0, 7); m = shiftMonth(m, 1)) {
      const day = `${m}-${String(autoDay).padStart(2, '0')}`;
      if (day >= autoSince && day <= today) months.push(m);
    }
    return [{ ...pocket, autoAmount, months }];
  });
  const ids = due.flatMap(({ id, months }) => months.map((month) => scheduleId(id, month)));
  if (ids.length === 0) return [];

  const made = await db
    .select({ id: pocketMovements.id })
    .from(pocketMovements)
    .where(inArray(pocketMovements.id, ids));
  const done = new Set(made.map(({ id }) => id));
  return due
    .map(({ months, ...pocket }) => ({
      ...pocket,
      months: months.filter((month) => !done.has(scheduleId(pocket.id, month))),
    }))
    .filter(({ months }) => months.length > 0);
}

/**
 * Makes the monthly contributions that are due. Safe to call at any time: the id of each one comes
 * from its pocket and month. One that the account cannot cover is tried again on the next call.
 */
export async function runPocketSchedule(userId: string) {
  const today = bogotaToday();
  // Runs every time the app opens. Most of them there is nothing to do, nor to lock.
  if ((await findDue(getDb(), userId, today)).length === 0) return { made: 0 };

  const made = await getDb().transaction(async (tx) => {
    // Read again: another phone could have made them in between.
    const due = await findDue(tx, userId, today);
    const available = await getAllAvailable(tx, userId);
    const deposits: (typeof pocketMovements.$inferInsert)[] = [];
    const complete: string[] = [];
    for (const { id, accountId, goalAmount, autoAmount, balance, months } of due) {
      let saved = balance;
      for (const month of months) {
        const missing = goalAmount === null ? autoAmount : goalAmount - saved;
        if (missing <= 0) {
          complete.push(id);
          break;
        }
        const amount = Math.min(autoAmount, missing);
        const free = available.get(accountId) ?? 0;
        if (amount > free) continue;
        deposits.push({
          id: scheduleId(id, month),
          userId,
          type: 'deposit',
          origin: 'schedule',
          amount,
          toPocketId: id,
          date: today,
        });
        saved += amount;
        available.set(accountId, free - amount);
      }
    }
    if (complete.length > 0) {
      // With the goal met there is nothing to owe. Otherwise, taking the money out later would
      // set it aside again for every month that went by.
      await tx
        .update(pockets)
        .set({ autoSince: bogotaToday(1) })
        .where(and(eq(pockets.userId, userId), inArray(pockets.id, complete)));
    }
    if (deposits.length > 0) await tx.insert(pocketMovements).values(deposits);
    return deposits.length;
  });
  return { made };
}
