import { test } from 'node:test';
import { eq } from 'drizzle-orm';

import { expect, newId, newUser } from './setup';

const { getDb } = await import('~/server/db/client');
const { pocketMovements } = await import('~/server/db/schema');
const { accountRepository } = await import('~/server/repositories/accounts');
const { pocketRepository } = await import('~/server/repositories/pockets');
const { getSummary } = await import('~/server/repositories/summary');
const { getHistory } = await import('~/server/repositories/history');
const { transactionRepository } = await import('~/server/repositories/transactions');
const { transferRepository } = await import('~/server/repositories/transfers');

const random = (limit: number) => Math.floor(Math.random() * limit);

type Saved =
  | { kind: 'transaction'; type: 'income' | 'expense'; amount: number; account: string }
  | { kind: 'transfer'; amount: number; from: string; to: string };

test('hundreds of operations in any order leave every balance exact', async () => {
  const user = await newUser();
  const { userId } = user;
  const accounts = [user.bank, user.cash];
  const initial = { [user.bank]: 1_000_000, [user.cash]: 0 };
  const pocketIds = [newId(), newId()];
  for (const [index, id] of pocketIds.entries()) {
    await pocketRepository.create(userId, {
      id,
      name: `Cajita ${index}`,
      description: '',
      accountId: accounts[index],
      goalAmount: index === 0 ? 90_000 : null,
      deadline: null,
      autoAmount: null,
      autoDay: null,
      incomePercent: 12.5,
    });
  }
  const saved = new Map<string, Saved>();
  let rejected = 0;

  const attempt = async (operation: () => Promise<unknown>) => {
    try {
      await operation();
      return true;
    } catch (error) {
      // Only the messages meant for the user: anything else is a bug.
      expect('status' in (error as object)).toBe(true);
      rejected += 1;
      return false;
    }
  };

  async function writeTransaction(id: string, isNew: boolean) {
    const type = random(2) === 0 ? 'income' : 'expense';
    const [amount, account] = [1 + random(200_000), accounts[random(2)]];
    const body = {
      type,
      amount,
      accountId: account,
      categoryId: user.category(type === 'income' ? 'Salario' : 'Mercado'),
      date: '2026-05-10',
      note: '',
    };
    const done = await attempt(() =>
      isNew
        ? transactionRepository.create(userId, { ...body, id })
        : transactionRepository.update(userId, id, body),
    );
    if (done) saved.set(id, { kind: 'transaction', type, amount, account });
  }

  async function writeTransfer(id: string, isNew: boolean) {
    const from = random(2);
    const amount = 1 + random(400_000);
    const body = {
      amount,
      fromAccountId: accounts[from],
      toAccountId: accounts[1 - from],
      date: '2026-05-11',
      note: '',
    };
    const done = await attempt(() =>
      isNew
        ? transferRepository.create(userId, { ...body, id })
        : transferRepository.update(userId, id, body),
    );
    if (done) {
      saved.set(id, { kind: 'transfer', amount, from: accounts[from], to: accounts[1 - from] });
    }
  }

  async function check() {
    const expected = { ...initial };
    const totals = { income: 0, expense: 0 };
    for (const item of saved.values()) {
      if (item.kind === 'transfer') {
        expected[item.from] -= item.amount;
        expected[item.to] += item.amount;
      } else {
        expected[item.account] += item.type === 'income' ? item.amount : -item.amount;
        totals[item.type] += item.amount;
      }
    }
    const [list, pockets, summary, history] = await Promise.all([
      accountRepository.list(userId),
      pocketRepository.list(userId),
      getSummary(userId, '2026-05'),
      getHistory(userId, '2026-05'),
    ]);
    for (const { id, balance, reserved } of list) {
      expect(balance).toBe(expected[id]);
      const held = pockets.filter(({ accountId }) => accountId === id);
      expect(reserved).toBe(held.reduce((sum, pocket) => sum + pocket.balance, 0));
    }
    expect(pockets.every(({ balance }) => balance >= 0)).toBe(true);
    expect({ income: summary.income, expense: summary.expense }).toEqual(totals);
    expect(history.months.at(-1)).toEqual({ month: '2026-05', ...totals });
  }

  for (let step = 1; step <= 400; step += 1) {
    const ids = [...saved.keys()];
    const id = ids[random(ids.length)];
    const action = random(6);
    if (action === 0 && id) {
      const { kind } = saved.get(id) as Saved;
      const repository = kind === 'transfer' ? transferRepository : transactionRepository;
      if (await attempt(() => repository.remove(userId, id))) saved.delete(id);
    } else if (action === 1 && id) {
      const { kind } = saved.get(id) as Saved;
      await (kind === 'transfer' ? writeTransfer(id, false) : writeTransaction(id, false));
    } else if (action === 2) {
      await writeTransfer(newId(), true);
    } else if (action === 3) {
      const pocketId = pocketIds[random(2)];
      await attempt(() =>
        pocketRepository.move(userId, {
          id: newId(),
          amount: 1 + random(150_000),
          note: '',
          ...(random(2) === 0
            ? { type: 'deposit', toPocketId: pocketId }
            : { type: 'withdrawal', fromPocketId: pocketId }),
        }),
      );
    } else {
      await writeTransaction(newId(), true);
    }
    if (step % 20 === 0) await check();
  }
  // Otherwise the limits were never put to the test.
  expect(rejected > 0).toBe(true);
  const movements = await getDb()
    .select()
    .from(pocketMovements)
    .where(eq(pocketMovements.userId, userId));
  expect(movements.every(({ amount }) => amount > 0)).toBe(true);
});
