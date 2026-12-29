import { test } from 'node:test';

import { expect } from '../../support/expect';
import { email, password, post } from '../../support/session';

test('stops who tries many passwords, without stopping the others', async () => {
  const address = email();
  const signUp = { name: 'Ana', username: 'ana', email: address, password };
  expect((await post('sign-up/email', signUp, '', '10.0.0.9')).status).toBe(200);
  const ways: [string, object][] = [
    ['sign-in/username', { username: 'ana', password: 'otra-clave' }],
    ['sign-in/email', { email: address, password: 'otra-clave' }],
    ['sign-in/recovery', { user: 'ana', code: '0000-0000-0000-0000', password: 'una-nueva-1' }],
  ];
  for (const [path, body] of ways) {
    const answers = [];
    for (let count = 0; count < 11; count += 1) {
      answers.push((await post(path, body, '', '10.0.0.1')).status);
    }
    expect([...new Set(answers.slice(0, 10))]).toEqual([401]);
    expect(answers[10]).toBe(429);
  }
  const right = { username: 'ana', password };
  expect((await post('sign-in/username', right, '', '10.0.0.1')).status).toBe(429);
  expect((await post('sign-in/username', right, '', '10.0.0.2')).status).toBe(200);
});

test('stops who tries one user from many addresses, whether or not it exists', async () => {
  const signIn = (username: string, key: string, address?: string) =>
    post('sign-in/username', { username, password: key }, '', address);
  const signUp = { name: 'Eva', username: 'eva', email: email(), password };
  expect((await post('sign-up/email', signUp, '', '10.0.7.7')).status).toBe(200);
  for (const username of ['eva', 'no-existe']) {
    const answers = await Promise.all(
      Array.from({ length: 24 }, async () => (await signIn(username, 'otra-clave')).status),
    );
    expect(answers.filter((status) => status === 401).length).toBe(20);
    expect(answers.filter((status) => status === 429).length).toBe(4);
  }
  // Not even with the right one, or it would tell which it is. In capitals it is the same user.
  const blocked = await signIn('EVA', password);
  expect([blocked.status, (await blocked.json()).code]).toEqual([429, 'TOO_MANY_ATTEMPTS']);
  // From where she is already signed in, she can. And that starts the count again.
  expect((await signIn('eva', password, '10.0.7.7')).status).toBe(200);
  expect((await signIn('eva', 'otra-clave')).status).toBe(401);
});

test('the wait of a user ends after an hour', async (context) => {
  const signIn = () => post('sign-in/username', { username: 'nadie', password: 'otra-clave' });
  for (let count = 0; count < 20; count += 1) await signIn();
  expect((await signIn()).status).toBe(429);
  context.mock.timers.enable({ apis: ['Date'], now: Date.now() + 61 * 60_000 });
  expect((await signIn()).status).toBe(401);
});
