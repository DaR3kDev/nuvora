import { test } from 'node:test';

import { createOutbox, type Waiting } from '~/shared/api/outbox/outbox-queue';

import { expect } from '../support/expect';

const item = (id: string): Waiting => ({
  id,
  path: '/api/transactions',
  body: { id },
  title: 'Mercado',
  amount: -1000,
  date: '2026-01-01',
});

function start() {
  const saved = new Map<string, Waiting[]>();
  const answers = new Map<string, number | undefined>();
  const sent: string[] = [];
  let refreshed = 0;
  const create = () =>
    createOutbox({
      file: {
        read: (userId) => saved.get(userId) ?? [],
        write: (userId, items) => void saved.set(userId, items),
      },
      send: async ({ id }) => {
        await null;
        if (answers.has(id)) {
          throw Object.assign(new Error('No se puede.'), { status: answers.get(id) });
        }
        sent.push(id);
      },
      onSent: () => {
        refreshed += 1;
      },
    });
  return { saved, answers, sent, create, refreshes: () => refreshed };
}

const ids = (items: Waiting[] = []) => items.map(({ id }) => id);

test('keeps what is waiting when the app closes, and sends it once and in order', async () => {
  const { saved, answers, sent, create, refreshes } = start();
  const first = create();
  first.open('ana');
  for (const id of ['a', 'b']) first.add(item(id));
  answers.set('a', undefined);
  await first.sendAll();
  expect([sent, ids(saved.get('ana'))]).toEqual([[], ['a', 'b']]);

  answers.clear();
  const second = create();
  second.open('ana');
  await Promise.all([second.sendAll(), second.sendAll()]);
  expect([sent, ids(saved.get('ana')), refreshes()]).toEqual([['a', 'b'], [], 1]);
});

test('sets apart what the server rejects, and retries what failed by itself', async () => {
  const { answers, sent, create } = start();
  const outbox = create();
  outbox.open('ana');
  for (const id of ['bad', 'busy', 'good']) outbox.add(item(id));
  answers.set('bad', 409).set('busy', 503);
  await outbox.sendAll();
  expect(sent).toEqual(['good']);
  expect(outbox.store.getState().items.map(({ id, problem }) => [id, problem])).toEqual([
    ['bad', 'No se puede.'],
    ['busy', undefined],
  ]);
  answers.clear();
  await outbox.sendAll();
  expect(sent).toEqual(['good', 'busy']);
  outbox.discard('bad');
  expect(outbox.store.getState().items).toEqual([]);
});

test('never sends or shows what belongs to another user', async () => {
  const { saved, sent, create } = start();
  const outbox = create();
  outbox.open('ana');
  for (const id of ['a', 'b']) outbox.add(item(id));
  const sending = outbox.sendAll();
  outbox.open('luis');
  expect(outbox.store.getState().items).toEqual([]);
  await sending;
  expect([sent, ids(saved.get('ana')), saved.get('luis')]).toEqual([['a'], ['b'], undefined]);
  outbox.add(item('c'));
  outbox.forget('ana');
  expect([saved.get('ana'), ids(saved.get('luis'))]).toEqual([[], ['c']]);
});
