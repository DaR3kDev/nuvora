import { and, between, desc, eq } from 'drizzle-orm';
import type { CategoryIcon } from '~/entities/category/model/category';
import {
  type Transaction,
  type TransactionInput,
  transactionSchema,
} from '~/entities/transaction/model/transaction';
import { monthSchema } from '~/shared/lib/date';

import { getDb, type Tx } from '../db/client';
import { accounts, categories, transactions } from '../db/schema';
import { HttpError } from '../http/route';
import { checkSameRecord, parse, parseNewId } from '../http/validate';
import { distributeIncome, reverseIncome } from './income-distribution';

const notFound = () => new HttpError(404, 'Ese movimiento ya no existe.');

const owned = (userId: string, id: string) =>
  and(eq(transactions.id, id), eq(transactions.userId, userId));

const relations = {
  account: { columns: { name: true } },
  category: { columns: { name: true, icon: true } },
} as const;

type Row = TransactionInput & {
  id: string;
  account: { name: string };
  category: { name: string; icon: string };
};

function toTransaction({ account, category, ...row }: Row): Transaction {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount,
    accountId: row.accountId,
    categoryId: row.categoryId,
    note: row.note,
    date: row.date,
    accountName: account.name,
    categoryName: category.name,
    categoryIcon: category.icon as CategoryIcon,
  };
}

/** The account and category must belong to the user, and the category must match the type. */
async function checkReferences(tx: Tx, userId: string, input: TransactionInput) {
  const [[account], [category]] = await Promise.all([
    tx
      .select({ id: accounts.id })
      .from(accounts)
      .where(and(eq(accounts.id, input.accountId), eq(accounts.userId, userId))),
    tx
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.id, input.categoryId),
          eq(categories.userId, userId),
          eq(categories.type, input.type),
        ),
      ),
  ]);
  if (!account || !category) {
    throw new HttpError(400, 'Elige una cuenta y una categoría del mismo tipo que el movimiento.');
  }
}

export const transactionRepository = {
  async list(userId: string, month: string) {
    parse(monthSchema, month);
    const rows = await getDb().query.transactions.findMany({
      where: and(
        eq(transactions.userId, userId),
        between(transactions.date, `${month}-01`, `${month}-31`),
      ),
      orderBy: [desc(transactions.date), desc(transactions.createdAt)],
      with: relations,
    });
    return rows.map(toTransaction);
  },

  async get(userId: string, id: string) {
    const row = await getDb().query.transactions.findFirst({
      where: owned(userId, id),
      with: relations,
    });
    if (!row) throw notFound();
    return toTransaction(row);
  },

  async create(userId: string, body: unknown) {
    const id = parseNewId(body);
    const input = parse(transactionSchema, body);
    await getDb().transaction(async (tx) => {
      const [existing] = await tx.select().from(transactions).where(eq(transactions.id, id));
      if (existing) {
        if (existing.userId !== userId) throw notFound();
        checkSameRecord(existing, input);
        return;
      }
      await checkReferences(tx, userId, input);
      await tx.insert(transactions).values({ ...input, id, userId });
      if (input.type === 'income') await distributeIncome(tx, userId, { ...input, id });
    });
    return { id };
  },

  async update(userId: string, id: string, body: unknown) {
    const input = parse(transactionSchema, body);
    await getDb().transaction(async (tx) => {
      const [current] = await tx.select().from(transactions).where(owned(userId, id));
      if (!current) throw notFound();
      await checkReferences(tx, userId, input);
      await tx.update(transactions).set(input).where(owned(userId, id));

      const moneyChanged =
        current.type !== input.type ||
        current.amount !== input.amount ||
        current.accountId !== input.accountId;
      if (!moneyChanged) return;
      // Incomes that were never shared out stay that way when they are corrected.
      const reversed = await reverseIncome(tx, userId, id);
      if (reversed && input.type === 'income') {
        await distributeIncome(tx, userId, { ...input, id });
      }
    });
    return { id };
  },

  async remove(userId: string, id: string) {
    await getDb().transaction(async (tx) => {
      const deleted = await tx
        .delete(transactions)
        .where(owned(userId, id))
        .returning({ id: transactions.id });
      if (deleted.length === 0) throw notFound();
      await reverseIncome(tx, userId, id);
    });
  },
};
