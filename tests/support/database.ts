import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after } from 'node:test';
import { migrate } from 'drizzle-orm/libsql/migrator';

// Always a database of their own, whatever `.env` says: the tests never reach the real one.
const folder = mkdtempSync(join(tmpdir(), 'nuvora-test-'));
process.env.TURSO_DATABASE_URL = `file:${join(folder, 'test.sqlite').replaceAll('\\', '/')}`;
process.env.TURSO_AUTH_TOKEN = '';

const { getDb } = await import('~/server/db/client');
const { users } = await import('~/server/db/schema');
const { setUpUser } = await import('~/server/auth/set-up-user');
const { accountRepository } = await import('~/server/repositories/accounts');
const { categoryRepository } = await import('~/server/repositories/categories');
const { pocketRepository } = await import('~/server/repositories/pockets');
const { transactionRepository } = await import('~/server/repositories/transactions');

await migrate(getDb(), { migrationsFolder: 'drizzle' });

after(() => {
  try {
    rmSync(folder, { recursive: true, force: true });
  } catch {
    // Windows keeps the file open until the process ends.
  }
});

export const newId = () => crypto.randomUUID();

/** A new user with two accounts and the starting categories. */
export async function newUser() {
  const userId = newId();
  const now = new Date();
  await getDb()
    .insert(users)
    .values({
      id: userId,
      name: 'Ana',
      email: `${userId}@example.com`,
      createdAt: now,
      updatedAt: now,
    });
  await setUpUser(userId);
  const [bank, cash] = [newId(), newId()];
  await accountRepository.create(userId, {
    id: bank,
    name: 'Banco',
    type: 'bank',
    initialBalance: 1_000_000,
  });
  await accountRepository.create(userId, {
    id: cash,
    name: 'Efectivo',
    type: 'cash',
    initialBalance: 0,
  });
  const categories = await categoryRepository.list(userId);
  const category = (name: string) => categories.find((item) => item.name === name)?.id as string;
  const balance = async (id: string) => (await accountRepository.get(userId, id)).balance;
  /** Writes down an expense, from the bank unless it says otherwise. Gives back its id. */
  const spend = async (
    amount: number,
    name: string,
    date: string,
    { accountId = bank, note = '' } = {},
  ) => {
    const id = newId();
    const expense = {
      id,
      type: 'expense',
      amount,
      accountId,
      categoryId: category(name),
      date,
      note,
    };
    await transactionRepository.create(userId, expense);
    return id;
  };
  return { userId, bank, cash, category, balance, spend };
}

/** A pocket with nothing special but what is in `changes`. Gives back its id. */
export async function newPocket(userId: string, accountId: string, changes: object = {}) {
  const id = newId();
  await pocketRepository.create(userId, {
    id,
    name: 'Ahorro',
    description: '',
    accountId,
    goalAmount: null,
    deadline: null,
    autoAmount: null,
    autoDay: null,
    incomePercent: 0,
    ...changes,
  });
  return id;
}

/** A user with three expenses, each with a text that is hard to treat. */
export async function withExpenses() {
  const user = await newUser();
  await user.spend(20_000, 'Restaurantes', '2026-03-05', { note: 'Café con ÑAME' });
  await user.spend(35_000, 'Mercado', '2026-04-30', { note: '100% fruta' });
  await user.spend(5_000, 'Mercado', '2026-05-01', { note: '=1+1;"x"' });
  return user;
}
