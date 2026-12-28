import { and, between, desc, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { type Transfer, transferSchema } from '~/entities/transfer/model/transfer';
import { monthSchema, rangeOf } from '~/shared/lib/date';
import { formatMoney } from '~/shared/lib/money';

import { getDb, type Tx } from '../db/client';
import { accounts, transfers } from '../db/schema';
import { HttpError } from '../http/route';
import { parse, parseNewId, wasSaved } from '../http/validate';
import { accountReserved, getAvailable } from '../rules/balances';
import { checkOpenAccounts } from '../rules/open-accounts';
import { matches, type Search } from '../rules/text-search';

const notFound = () => new HttpError(404, 'Esa transferencia ya no existe.');

const owned = (userId: string, id: string) =>
  and(eq(transfers.id, id), eq(transfers.userId, userId));

const from = alias(accounts, 'from_account');
const to = alias(accounts, 'to_account');

const select = () =>
  getDb()
    .select({
      id: transfers.id,
      amount: transfers.amount,
      fromAccountId: transfers.fromAccountId,
      toAccountId: transfers.toAccountId,
      note: transfers.note,
      date: transfers.date,
      fromName: from.name,
      toName: to.name,
    })
    .from(transfers)
    .innerJoin(from, eq(from.id, transfers.fromAccountId))
    .innerJoin(to, eq(to.id, transfers.toAccountId));

/**
 * Runs `write` and undoes it when it takes money that a pocket of the accounts holds. An account
 * without pockets can go below zero, as with an expense: maybe an income is still to be recorded.
 */
async function keepingPockets(
  tx: Tx,
  userId: string,
  accountIds: string[],
  write: () => Promise<unknown>,
) {
  const ids = [...new Set(accountIds)];
  const availableNow = () => Promise.all(ids.map((id) => getAvailable(tx, userId, id)));
  const before = await availableNow();
  await write();
  const after = await availableNow();
  for (const [index, id] of ids.entries()) {
    const [had, has] = [before[index], after[index]];
    if (has >= 0 || has >= had) continue;
    const [account] = await tx
      .select({ name: accounts.name, reserved: accountReserved })
      .from(accounts)
      .where(eq(accounts.id, id));
    if (account.reserved > 0) {
      throw new HttpError(
        409,
        `${account.name} solo tiene ${formatMoney(Math.max(had, 0))} fuera de las cajitas.`,
      );
    }
  }
}

export const transferRepository = {
  list(userId: string, month: string): Promise<Transfer[]> {
    parse(monthSchema, month);
    return select()
      .where(and(eq(transfers.userId, userId), between(transfers.date, ...rangeOf(month))))
      .orderBy(desc(transfers.date), desc(transfers.createdAt));
  },

  search(userId: string, search: Search, limit: number): Promise<Transfer[]> {
    const columns = {
      text: sql`${transfers.note} || ' ' || ${from.name} || ' ' || ${to.name}`,
      amount: transfers.amount,
      date: transfers.date,
    };
    return select()
      .where(and(eq(transfers.userId, userId), matches(search, columns)))
      .orderBy(desc(transfers.date), desc(transfers.createdAt))
      .limit(limit);
  },

  async get(userId: string, id: string): Promise<Transfer> {
    const [transfer] = await select().where(owned(userId, id));
    if (!transfer) throw notFound();
    return transfer;
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(transferSchema, body);
    await getDb().transaction(async (tx) => {
      const [existing] = await tx.select().from(transfers).where(eq(transfers.id, id));
      if (wasSaved(existing, userId, input, notFound)) return;
      await checkOpenAccounts(tx, userId, [input.fromAccountId, input.toAccountId]);
      await keepingPockets(tx, userId, [input.fromAccountId], () =>
        tx.insert(transfers).values({ ...input, id, userId }),
      );
    });
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const input = parse(transferSchema, body);
    await getDb().transaction(async (tx) => {
      const [current] = await tx.select().from(transfers).where(owned(userId, id));
      if (!current) throw notFound();
      await checkOpenAccounts(
        tx,
        userId,
        [input.fromAccountId, input.toAccountId],
        [current.fromAccountId, current.toAccountId],
      );
      // The account that had received the money can lose it too.
      await keepingPockets(tx, userId, [input.fromAccountId, current.toAccountId], () =>
        tx.update(transfers).set(input).where(owned(userId, id)),
      );
    });
    return { id };
  },

  async remove(userId: string, id: string) {
    await getDb().transaction(async (tx) => {
      const [current] = await tx.select().from(transfers).where(owned(userId, id));
      if (!current) throw notFound();
      await keepingPockets(tx, userId, [current.toAccountId], () =>
        tx.delete(transfers).where(owned(userId, id)),
      );
    });
  },
};
