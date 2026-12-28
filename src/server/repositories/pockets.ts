import { and, eq, inArray, ne, or } from 'drizzle-orm';
import { type Pocket, pocketSchema, pocketStatusSchema } from '~/entities/pocket/model/pocket';
import { formatPercent, sumPercents } from '~/shared/lib/percent';

import { byName } from '../db/by-name';
import { type Db, getDb, type Tx } from '../db/client';
import { accounts, pocketMovements, pockets, salaryParts } from '../db/schema';
import { HttpError } from '../http/route';
import { parse, parseNewId, wasSaved } from '../http/validate';
import { getPocketBalance, pocketBalance } from '../rules/balances';
import { findPocket, noPocket, ownedPocket } from '../rules/find-pocket';
import { checkOpenAccounts } from '../rules/open-accounts';
import { runPocketSchedule } from '../rules/pocket-schedule';
import { bogotaToday } from '../rules/today';
import { listPocketMovements, movePocketMoney } from './pocket-movements';

const select = (db: Db | Tx) =>
  db
    .select({
      id: pockets.id,
      name: pockets.name,
      description: pockets.description,
      accountId: pockets.accountId,
      accountName: accounts.name,
      goalAmount: pockets.goalAmount,
      deadline: pockets.deadline,
      status: pockets.status,
      autoAmount: pockets.autoAmount,
      autoDay: pockets.autoDay,
      incomePercent: pockets.incomePercent,
      balance: pocketBalance,
    })
    .from(pockets)
    .innerJoin(accounts, eq(accounts.id, pockets.accountId));

/** The pockets of an account that receive money cannot ask for more than the whole income. */
async function checkPercent(
  tx: Tx,
  pocket: { id: string; accountId: string; incomePercent: number },
) {
  const others = await tx
    .select({ percent: pockets.incomePercent })
    .from(pockets)
    .where(
      and(
        eq(pockets.accountId, pocket.accountId),
        ne(pockets.id, pocket.id),
        inArray(pockets.status, ['active', 'paused']),
      ),
    );
  const taken = sumPercents(others.map(({ percent }) => percent));
  const free = sumPercents([100, -taken]);
  if (pocket.incomePercent > free) {
    throw new HttpError(
      409,
      `Las otras cajitas de esta cuenta ya reparten el ${formatPercent(taken)} % de los ingresos. Queda ${formatPercent(free)} %.`,
    );
  }
}

export const pocketRepository = {
  list(userId: string): Promise<Pocket[]> {
    return select(getDb()).where(eq(pockets.userId, userId)).orderBy(byName(pockets.name));
  },

  async get(userId: string, id: string): Promise<Pocket> {
    const [pocket] = await select(getDb()).where(ownedPocket(userId, id));
    if (!pocket) throw noPocket();
    return pocket;
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(pocketSchema, body);
    await getDb().transaction(async (tx) => {
      const [existing] = await tx.select().from(pockets).where(eq(pockets.id, id));
      if (wasSaved(existing, userId, input, noPocket)) return;
      await checkOpenAccounts(tx, userId, [input.accountId]);
      const [account] = await tx
        .select({ type: accounts.type })
        .from(accounts)
        .where(and(eq(accounts.id, input.accountId), eq(accounts.userId, userId)));
      if (account.type === 'card') {
        throw new HttpError(400, 'Una tarjeta de crédito no puede tener cajitas.');
      }
      await checkPercent(tx, { ...input, id });
      await tx
        .insert(pockets)
        .values({ ...input, id, userId, autoSince: input.autoAmount ? bogotaToday() : null });
    });
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const { accountId, ...input } = parse(pocketSchema, body);
    await getDb().transaction(async (tx) => {
      const current = await findPocket(tx, userId, id);
      if (accountId !== current.accountId) {
        throw new HttpError(409, 'No se puede cambiar la cuenta de una cajita.');
      }
      if (current.status === 'active' || current.status === 'paused') {
        await checkPercent(tx, { id, accountId, incomePercent: input.incomePercent });
      }
      const sameSchedule =
        current.autoAmount === input.autoAmount && current.autoDay === input.autoDay;
      const autoSince = input.autoAmount ? bogotaToday() : null;
      await tx
        .update(pockets)
        .set({ ...input, autoSince: sameSchedule ? current.autoSince : autoSince })
        .where(ownedPocket(userId, id));
    });
    return { id };
  },

  async setStatus(userId: string, id: string, body: unknown) {
    const { status } = parse(pocketStatusSchema, body);
    await getDb().transaction(async (tx) => {
      const current = await findPocket(tx, userId, id);
      if (current.status === status) return;
      if (status === 'archived' && (await getPocketBalance(tx, id)) !== 0) {
        throw new HttpError(409, 'Retira o traslada el dinero antes de archivar la cajita.');
      }
      if (status === 'active' || status === 'paused') {
        await checkOpenAccounts(tx, userId, [current.accountId]);
        await checkPercent(tx, current);
      }
      // Months spent paused, completed or archived are not charged when it becomes active again.
      const autoSince =
        status === 'active' && current.autoAmount ? bogotaToday() : current.autoSince;
      await tx.update(pockets).set({ status, autoSince }).where(ownedPocket(userId, id));
    });
    return { id };
  },

  /** One that has held money keeps its history: it can only be archived. */
  async remove(userId: string, id: string) {
    await getDb().transaction(async (tx) => {
      await findPocket(tx, userId, id);
      const [movement] = await tx
        .select({ id: pocketMovements.id })
        .from(pocketMovements)
        .where(or(eq(pocketMovements.fromPocketId, id), eq(pocketMovements.toPocketId, id)))
        .limit(1);
      if (movement) {
        throw new HttpError(409, 'No se puede eliminar: la cajita tiene historial. Archívala.');
      }
      await tx.update(salaryParts).set({ pocketId: null }).where(eq(salaryParts.pocketId, id));
      await tx.delete(pockets).where(ownedPocket(userId, id));
    });
  },

  listMovements: listPocketMovements,
  move: movePocketMoney,
  runSchedule: runPocketSchedule,
};
