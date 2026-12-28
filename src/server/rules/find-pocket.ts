import { and, eq } from 'drizzle-orm';

import type { Db, Tx } from '../db/client';
import { pockets } from '../db/schema';
import { HttpError } from '../http/route';

export const noPocket = () => new HttpError(404, 'Esa cajita ya no existe.');

export const ownedPocket = (userId: string, id: string) =>
  and(eq(pockets.id, id), eq(pockets.userId, userId));

/** The pocket, if it is the user's. Otherwise it answers that it does not exist. */
export async function findPocket(db: Db | Tx, userId: string, id: string) {
  const [pocket] = await db.select().from(pockets).where(ownedPocket(userId, id));
  if (!pocket) throw noPocket();
  return pocket;
}
