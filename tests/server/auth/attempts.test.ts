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
