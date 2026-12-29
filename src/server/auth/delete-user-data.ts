import { eq } from 'drizzle-orm';

import { getDb } from '../db/client';
import {
  accounts,
  categories,
  debtPayments,
  debts,
  pocketMovements,
  pockets,
  quietDays,
  recoveryCodes,
  recurring,
  salaryParts,
  salaryPlans,
  transactions,
  transfers,
  users,
} from '../db/schema';

// Each one before the tables it points to.
const tables = [
  debtPayments,
  debts,
  pocketMovements,
  salaryParts,
  salaryPlans,
  transfers,
  recurring,
  transactions,
  pockets,
  categories,
  accounts,
  quietDays,
  recoveryCodes,
];

/**
 * Everything the user recorded, and the user with their sessions: all of it or nothing. Better Auth
 * would delete the user right after, and a failure in between would leave an empty account.
 */
export async function deleteUserData(userId: string) {
  // In one trip. The user goes last, because everything else points to it.
  const [first, ...rest] = tables.map((table) =>
    getDb().delete(table).where(eq(table.userId, userId)),
  );
  await getDb().batch([first, ...rest, getDb().delete(users).where(eq(users.id, userId))]);
}
