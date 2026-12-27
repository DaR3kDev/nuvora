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

/** Everything the user recorded. Better Auth deletes the user and their sessions right after. */
export async function deleteUserData(userId: string) {
  await getDb().transaction(async (tx) => {
    for (const table of tables) await tx.delete(table).where(eq(table.userId, userId));
  });
}
