import { and, desc, eq, or } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { type PocketMovement, pocketMovementSchema } from '~/entities/pocket/model/movement';
import { formatMoney } from '~/shared/lib/money';

import { getDb } from '../db/client';
import { pocketMovements, pockets } from '../db/schema';
import { HttpError } from '../http/route';
import { parse, parseNewId, wasSaved } from '../http/validate';
import { getAvailable, getPocketBalance } from '../rules/balances';
import { findPocket, noPocket } from '../rules/find-pocket';
import { bogotaToday } from '../rules/today';

/** Everything that went in or out of a pocket, from the newest. */
export async function listPocketMovements(
  userId: string,
  pocketId: string,
): Promise<PocketMovement[]> {
  await findPocket(getDb(), userId, pocketId);
  const from = alias(pockets, 'from_pocket');
  const to = alias(pockets, 'to_pocket');
  return getDb()
    .select({
      id: pocketMovements.id,
      type: pocketMovements.type,
      origin: pocketMovements.origin,
      amount: pocketMovements.amount,
      fromPocketId: pocketMovements.fromPocketId,
      toPocketId: pocketMovements.toPocketId,
      fromName: from.name,
      toName: to.name,
      note: pocketMovements.note,
      date: pocketMovements.date,
    })
    .from(pocketMovements)
    .leftJoin(from, eq(from.id, pocketMovements.fromPocketId))
    .leftJoin(to, eq(to.id, pocketMovements.toPocketId))
    .where(
      and(
        eq(pocketMovements.userId, userId),
        or(eq(pocketMovements.fromPocketId, pocketId), eq(pocketMovements.toPocketId, pocketId)),
      ),
    )
    .orderBy(desc(pocketMovements.date), desc(pocketMovements.createdAt));
}

/** Contributes, withdraws or transfers. The checks and the write share one transaction. */
export async function movePocketMoney(userId: string, body: unknown) {
  const id = parseNewId(body);
  const input = parse(pocketMovementSchema, body);
  await getDb().transaction(async (tx) => {
    const [existing] = await tx.select().from(pocketMovements).where(eq(pocketMovements.id, id));
    if (wasSaved(existing, userId, input, noPocket)) return;

    const from = 'fromPocketId' in input ? await findPocket(tx, userId, input.fromPocketId) : null;
    const to = 'toPocketId' in input ? await findPocket(tx, userId, input.toPocketId) : null;
    if (to && to.status !== 'active' && to.status !== 'paused') {
      throw new HttpError(409, `Reactiva «${to.name}» para agregarle dinero.`);
    }
    if (from) {
      const balance = await getPocketBalance(tx, from.id);
      if (input.amount > balance) {
        throw new HttpError(409, `«${from.name}» solo tiene ${formatMoney(balance)}.`);
      }
    }
    if (from && to) {
      if (from.id === to.id) throw new HttpError(400, 'Elige dos cajitas distintas.');
      if (from.accountId !== to.accountId) {
        throw new HttpError(409, 'Solo puedes trasladar entre cajitas de la misma cuenta.');
      }
    } else if (to) {
      const available = await getAvailable(tx, userId, to.accountId);
      if (input.amount > available) {
        throw new HttpError(
          409,
          `La cuenta solo tiene ${formatMoney(Math.max(available, 0))} disponibles.`,
        );
      }
    }
    await tx
      .insert(pocketMovements)
      .values({ ...input, id, userId, origin: 'manual', date: bogotaToday() });
  });
  return { id };
}
