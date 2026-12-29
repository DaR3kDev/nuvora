import { eq } from 'drizzle-orm';

import { newId, newPocket, type newUser } from './database';

const { getDb } = await import('~/server/db/client');
const schema = await import('~/server/db/schema');
const { bogotaToday } = await import('~/server/rules/today');
const { debtRepository } = await import('~/server/repositories/debts');
const { pocketRepository } = await import('~/server/repositories/pockets');
const { recurringRepository } = await import('~/server/repositories/recurring');
const { salaryPlanRepository } = await import('~/server/repositories/salary-plan');
const { transferRepository } = await import('~/server/repositories/transfers');

const modules = {
  'accounts/index': await import('~/app/api/accounts/index+api'),
  'accounts/[id]': await import('~/app/api/accounts/[id]+api'),
  'accounts/[id]/card': await import('~/app/api/accounts/[id]/card+api'),
  'accounts/[id]/status': await import('~/app/api/accounts/[id]/status+api'),
  'budgets/index': await import('~/app/api/budgets/index+api'),
  'budgets/[id]': await import('~/app/api/budgets/[id]+api'),
  'categories/index': await import('~/app/api/categories/index+api'),
  'categories/[id]': await import('~/app/api/categories/[id]+api'),
  'debts/index': await import('~/app/api/debts/index+api'),
  'debts/[id]/index': await import('~/app/api/debts/[id]/index+api'),
  'debts/[id]/payments/index': await import('~/app/api/debts/[id]/payments/index+api'),
  'debts/[id]/payments/[paymentId]': await import('~/app/api/debts/[id]/payments/[paymentId]+api'),
  'devices/index': await import('~/app/api/devices/index+api'),
  'devices/[id]': await import('~/app/api/devices/[id]+api'),
  export: await import('~/app/api/export+api'),
  history: await import('~/app/api/history+api'),
  'import/index': await import('~/app/api/import/index+api'),
  'import/undo': await import('~/app/api/import/undo+api'),
  'pocket-movements': await import('~/app/api/pocket-movements+api'),
  'pocket-schedule': await import('~/app/api/pocket-schedule+api'),
  'pockets/index': await import('~/app/api/pockets/index+api'),
  'pockets/[id]/index': await import('~/app/api/pockets/[id]/index+api'),
  'pockets/[id]/movements': await import('~/app/api/pockets/[id]/movements+api'),
  'pockets/[id]/status': await import('~/app/api/pockets/[id]/status+api'),
  'recurring/index': await import('~/app/api/recurring/index+api'),
  'recurring/[id]': await import('~/app/api/recurring/[id]+api'),
  'salary-plan': await import('~/app/api/salary-plan+api'),
  streak: await import('~/app/api/streak+api'),
  summary: await import('~/app/api/summary+api'),
  'transactions/index': await import('~/app/api/transactions/index+api'),
  'transactions/search': await import('~/app/api/transactions/search+api'),
  'transactions/[id]': await import('~/app/api/transactions/[id]+api'),
  'transfers/index': await import('~/app/api/transfers/index+api'),
  'transfers/[id]': await import('~/app/api/transfers/[id]+api'),
};

type Handler = (request: Request, params?: Record<string, string>) => Promise<Response>;

const query = 'month=2026-05&day=2026-05-10&text=mercado';
/** They write or delete, but only something of who asks for it. */
const harmless = [
  'DELETE salary-plan',
  'POST pocket-schedule',
  'POST import/undo',
  'POST streak',
  'DELETE devices/index',
];

/** Every operation of every route. `own` when asking for it never touches anybody else. */
export const requests = Object.entries(modules).flatMap(([file, routes]) =>
  Object.entries(routes as Record<string, Handler>).map(([method, handler]) => ({
    file,
    method,
    handler,
    query,
    params: { id: newId(), paymentId: newId() } as Record<string, string>,
    body: ['POST', 'PUT'].includes(method) ? {} : undefined,
    own: method === 'GET' || harmless.includes(`${method} ${file}`),
  })),
);

/** Of someone who is not here to sign in. */
async function openSession(userId: string) {
  const id = newId();
  const now = new Date();
  await getDb()
    .insert(schema.sessions)
    .values({
      id,
      token: newId(),
      userId,
      expiresAt: new Date(now.getTime() + 86_400_000),
      createdAt: now,
      updatedAt: now,
    });
  return id;
}

type User = Awaited<ReturnType<typeof newUser>>;

/** Someone with one of each thing, and how another person would try to reach them. */
export async function records({ userId, bank, cash, category, spend }: User) {
  const date = bogotaToday();
  const food = category('Mercado');
  const movement = {
    type: 'expense',
    amount: 7,
    accountId: bank,
    categoryId: food,
    date,
    note: '',
  };
  const expense = await spend(77_001, 'Mercado', date, { note: 'Secreto de Ana' });
  const pocketId = await newPocket(userId, bank, { name: 'Cajita de Ana' });
  await pocketRepository.move(userId, {
    id: newId(),
    type: 'deposit',
    toPocketId: pocketId,
    amount: 10_000,
    note: '',
  });
  const transfer = { fromAccountId: bank, toAccountId: cash, amount: 5_000, date, note: '' };
  const transferId = newId();
  await transferRepository.create(userId, { ...transfer, id: transferId });
  const debt = {
    kind: 'owe',
    person: 'Prima de Ana',
    amount: 50_000,
    accountId: bank,
    date,
    dueDate: null,
    note: '',
  };
  const [debtId, paymentId, recurringId] = [newId(), newId(), newId()];
  await debtRepository.create(userId, { ...debt, id: debtId });
  const payment = { amount: 1_000, accountId: bank, date };
  await debtRepository.addPayment(userId, debtId, { ...payment, id: paymentId });
  const repeated = { ...movement, date: bogotaToday(1), frequency: 'monthly', active: true };
  await recurringRepository.create(userId, { ...repeated, id: recurringId });
  const part = { id: newId(), name: 'Gastos', percent: 50, kind: 'spend', pocketId: null };
  const plan = { salary: null, parts: [{ ...part, categoryIds: [food] }] };
  await salaryPlanRepository.save(userId, plan);

  const ids: Record<string, string> = {
    accounts: bank,
    budgets: food,
    categories: food,
    debts: debtId,
    devices: await openSession(userId),
    pockets: pocketId,
    recurring: recurringId,
    transactions: expense,
    transfers: transferId,
  };
  const pocket = {
    name: 'Mía',
    description: '',
    accountId: bank,
    goalAmount: null,
    deadline: null,
    autoAmount: null,
    autoDay: null,
    incomePercent: 0,
  };
  // Right in everything, except in whose they are.
  const bodies: Record<string, object> = {
    'accounts/index': { id: bank, name: 'Mía', type: 'bank', initialBalance: 0 },
    'accounts/[id]': { name: 'Mía', type: 'card', initialBalance: 0 },
    'accounts/[id]/status': { archived: false },
    'budgets/[id]': { limit: 1 },
    'categories/index': { id: food, name: 'Mía', type: 'expense', icon: 'cart' },
    'categories/[id]': { name: 'Mía', type: 'expense', icon: 'cart' },
    'debts/index': { ...debt, id: newId() },
    'debts/[id]/index': { ...debt, accountId: null },
    'debts/[id]/payments/index': { ...payment, id: newId(), accountId: null },
    'debts/[id]/payments/[paymentId]': { ...payment, accountId: null },
    'import/index': { rows: [{ ...movement, copy: 0 }] },
    'import/undo': { ids: [`import_${expense}`] },
    'pocket-movements': {
      id: newId(),
      type: 'withdrawal',
      fromPocketId: pocketId,
      amount: 1,
      note: '',
    },
    'pockets/index': { ...pocket, id: newId() },
    'pockets/[id]/index': pocket,
    'pockets/[id]/status': { status: 'archived' },
    'recurring/index': { ...repeated, id: newId() },
    'recurring/[id]': repeated,
    'salary-plan': plan,
    streak: { date },
    'transactions/index': { ...movement, id: newId() },
    'transactions/[id]': movement,
    'transfers/index': { ...transfer, id: newId() },
    'transfers/[id]': transfer,
  };
  const { users, credentials, verifications, rateLimits, quietDays, ...all } = schema;
  const tables = Object.values(all).filter((one) => 'userId' in one);
  const rowsOf = (owner: string) =>
    Promise.all(
      tables.map((table) =>
        getDb()
          .select()
          .from(table as typeof schema.transactions)
          .where(eq((table as typeof schema.transactions).userId, owner)),
      ),
    );
  return {
    secrets: ['Secreto de Ana', 'Cajita de Ana', 'Prima de Ana', '77001', bank, pocketId],
    paramsOf: (file: string) => ({ id: ids[file.split('/')[0]], paymentId }),
    bodyOf: (file: string, method: string) =>
      method === 'POST' || method === 'PUT' ? bodies[file] : undefined,
    everything: () => rowsOf(userId),
    /** Without the categories, which everybody starts with, or where they are signed in. */
    async ownedBy(other: string) {
      const rows = (await rowsOf(other)).flat() as { icon?: string; token?: string }[];
      return rows.filter(({ icon, token }) => icon === undefined && token === undefined).length;
    },
  };
}
