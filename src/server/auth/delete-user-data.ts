import { eq } from 'drizzle-orm';

import { getDb } from '../db/client';
import {
  accounts,
  categories,
  pocketMovements,
  pockets,
  recurring,
  salaryParts,
  salaryPlans,
  transactions,
  transfers,
  users,
} from '../db/schema';

// Each one before the tables it points to.
const tables = [
  pocketMovements,
  salaryParts,
  salaryPlans,
  transfers,
  recurring,
  transactions,
  pockets,
  categories,
  accounts,
];

/**
 * Everything the user recorded, and the user with their sessions: all of it or nothing. Better Auth
 * would delete the user right after, and a failure in between would leave an empty account.
 */
export async function deleteUserData(userId: string) {
  await getDb().transaction(async (tx) => {
    for (const table of tables) await tx.delete(table).where(eq(table.userId, userId));
    await tx.delete(users).where(eq(users.id, userId));
  });
}
