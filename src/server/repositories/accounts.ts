import { and, eq, notExists, or, sql } from 'drizzle-orm';
import { type Account, accountSchema } from '~/entities/account/model/account';

import { type Db, getDb, type Tx } from '../db/client';
import { accounts, pockets, recurring, transactions, transfers } from '../db/schema';
import { HttpError } from '../http/route';
import { checkSameRecord, parse, parseNewId } from '../http/validate';
import { accountBalance, accountReserved } from './balances';

const notFound = () => new HttpError(404, 'Esa cuenta ya no existe.');

const owned = (userId: string, id: string) => and(eq(accounts.id, id), eq(accounts.userId, userId));

const select = (db: Db | Tx) =>
  db
    .select({
      id: accounts.id,
      name: accounts.name,
      type: accounts.type,
      initialBalance: accounts.initialBalance,
      balance: accountBalance,
      reserved: accountReserved,
    })
    .from(accounts);

export const accountRepository = {
  list(userId: string): Promise<Account[]> {
    return select(getDb())
      .where(eq(accounts.userId, userId))
      .orderBy(sql`${accounts.name} COLLATE NOCASE`);
  },

  async get(userId: string, id: string): Promise<Account> {
    const [account] = await select(getDb()).where(owned(userId, id));
    if (!account) throw notFound();
    return account;
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(accountSchema, body);
    await getDb()
      .insert(accounts)
      .values({ ...input, id, userId })
      .onConflictDoNothing();
    checkSameRecord(await this.get(userId, id), input);
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const input = parse(accountSchema, body);
    await getDb().transaction(async (tx) => {
      const [pocket] = await tx
        .select({ id: pockets.id })
        .from(pockets)
        .where(eq(pockets.accountId, id))
        .limit(1);
      if (pocket && input.type === 'card') {
        throw new HttpError(409, 'Una cuenta con cajitas no puede ser tarjeta de crédito.');
      }
      const updated = await tx
        .update(accounts)
        .set(input)
        .where(owned(userId, id))
        .returning({ id: accounts.id });
      if (updated.length === 0) throw notFound();
    });
    return { id };
  },

  async remove(userId: string, id: string) {
    const db = getDb();
    const deleted = await db
      .delete(accounts)
      .where(
        and(
          owned(userId, id),
          notExists(db.select().from(transactions).where(eq(transactions.accountId, id))),
          notExists(db.select().from(pockets).where(eq(pockets.accountId, id))),
          notExists(db.select().from(recurring).where(eq(recurring.accountId, id))),
          notExists(
            db
              .select()
              .from(transfers)
              .where(or(eq(transfers.fromAccountId, id), eq(transfers.toAccountId, id))),
          ),
        ),
      )
      .returning({ id: accounts.id });
    if (deleted.length === 0) {
      await this.get(userId, id);
      throw new HttpError(
        409,
        'No se puede eliminar: la cuenta tiene movimientos, cajitas o movimientos que se repiten.',
      );
    }
  },
};
