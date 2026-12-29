import { globSync } from 'node:fs';
import { test } from 'node:test';

import { withExpenses } from '../../support/database';
import { expect } from '../../support/expect';
import { records, requests } from '../../support/routes';
import { post, signUp } from '../../support/session';

type Handler = (request: Request, params?: Record<string, string>) => Promise<Response>;
type Call = {
  cookie?: string;
  params?: Record<string, string>;
  query?: string;
  body?: unknown;
  type?: string;
};

function call(handler: Handler, method: string, { cookie = '', params, query, body, type }: Call) {
  const headers = { cookie, 'Content-Type': type ?? 'application/json' };
  const url = `http://localhost:8081/api?${query ?? ''}`;
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return handler(new Request(url, { method, headers, body: text }), params);
}

const slashes = (path: string) => path.replaceAll('\\', '/');

test('no route is left out of these tests', () => {
  const files = globSync('src/app/api/**/*+api.ts').map(slashes);
  const known = [...new Set(requests.map(({ file }) => `src/app/api/${file}+api.ts`))];
  expect(known.sort()).toEqual(files.filter((file) => !file.includes('/auth/')).sort());
});

test('every route asks who it is', async () => {
  for (const { file, method, handler, params, query, body } of requests) {
    const answer = await call(handler, method, { params, query, body });
    expect(`${method} ${file} ${answer.status}`).toBe(`${method} ${file} 401`);
    expect(answer.headers.get('cache-control')).toBe('no-store');
  }
});

test('nobody reads, changes or deletes what belongs to someone else', async () => {
  const ana = await records(await withExpenses());
  const before = await ana.everything();
  const { cookie, userId } = await signUp();
  for (const { file, method, handler, query, body, own } of requests) {
    const answer = await call(handler, method, {
      cookie,
      query,
      params: ana.paramsOf(file),
      body: ana.bodyOf(file, method) ?? body,
    });
    const text = await answer.text();
    // What is asked by its id does not exist for others. The rest only has what is their own.
    const found = `${method} ${file} ${answer.status}`;
    if (file.includes('[')) expect(found).toBe(`${method} ${file} 404`);
    else if (!own) expect([400, 404, 409].includes(answer.status) || found).toBe(true);
    for (const secret of ana.secrets) {
      expect(text.includes(secret) && `${found} ${secret}`).toBe(false);
    }
  }
  expect(await ana.everything()).toEqual(before);
  expect(await ana.ownedBy(userId)).toBe(0);
});

test('only reads JSON, and not too much of it', async () => {
  const { cookie } = await signUp();
  const create = requests.find(
    ({ file, method }) => file === 'accounts/index' && method === 'POST',
  );
  const send = async (body: string, type?: string) =>
    (await call(create?.handler as Handler, 'POST', { cookie, body, type })).status;
  // What a form of another page could send without asking the browser first.
  expect(await send('{}', 'text/plain')).toBe(415);
  expect(await send('{')).toBe(400);
  expect(await send('null')).toBe(400);
  expect(await send(JSON.stringify({ name: 'a'.repeat(70_000) }))).toBe(413);
});

test('a closed session cannot change anything, although its cookie still reads', async () => {
  const { cookie } = await signUp();
  const [list, create] = ['GET', 'POST'].map(
    (method) =>
      requests.find((one) => one.file === 'accounts/index' && one.method === method)?.handler,
  ) as Handler[];
  const body = { id: crypto.randomUUID(), name: 'Banco', type: 'bank', initialBalance: 0 };
  expect((await call(create, 'POST', { cookie, body })).status).toBe(200);
  await post('sign-out', {}, cookie);
  const again = { ...body, id: crypto.randomUUID() };
  expect((await call(create, 'POST', { cookie, body: again })).status).toBe(401);
  // For five minutes at most: see `cookieCache` in `auth.ts`.
  expect((await call(list, 'GET', { cookie })).status).toBe(200);
});

test('a failure of the server does not tell what happened inside', async () => {
  const { route } = await import('~/server/http/route');
  const { cookie } = await signUp();
  const log = console.error;
  console.error = () => {};
  const answer = await call(
    route(async () => {
      throw new Error('SELECT * FROM secreto');
    }),
    'GET',
    { cookie },
  );
  console.error = log;
  expect([answer.status, await answer.text()]).toEqual([
    500,
    '{"error":"No se pudo acceder a tus datos."}',
  ]);
});
