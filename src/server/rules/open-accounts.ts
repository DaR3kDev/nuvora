import { and, eq, inArray } from 'drizzle-orm';

import type { Tx } from '../db/client';
import { accounts } from '../db/schema';
import { HttpError } from '../http/route';

/**
 * The accounts must belong to the user, and be in use: nobody would see money in an archived one.
 * A record can stay in the ones it already had (`kept`), so its history can be corrected.
 */
export async function checkOpenAccounts(
  tx: Tx,
  userId: string,
  accountIds: string[],
  kept: (string | null)[] = [],
) {
  const ids = [...new Set(accountIds)];
  const own = await tx
    .select({ id: accounts.id, name: accounts.name, archived: accounts.archived })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), inArray(accounts.id, ids)));
  if (own.length < ids.length) throw new HttpError(400, 'Elige una de tus cuentas.');
  const closed = own.find(({ id, archived }) => archived && !kept.includes(id));
  if (closed) {
    throw new HttpError(409, `«${closed.name}» está archivada. Reactívala para usarla.`);
  }
}
