import assert from 'node:assert/strict';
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

await migrate(getDb(), { migrationsFolder: 'drizzle' });

after(() => {
  try {
    rmSync(folder, { recursive: true, force: true });
  } catch {
    // Windows keeps the file open until the process ends.
  }
});

/** The few comparisons the tests need. */
export const expect = (value: unknown) => ({
  toBe: (other: unknown) => assert.equal(value, other),
  toEqual: (other: unknown) => assert.deepEqual(value, other),
  toContain: (part: string) =>
    assert.ok(String(value).includes(part), `${value} no contiene ${part}`),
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
  return { userId, bank, cash, category, balance };
}

/** The message a rejected operation shows to the user. */
export const failure = (operation: Promise<unknown>) =>
  operation.then(
    () => 'no falló',
    (error: Error) => error.message,
  );
