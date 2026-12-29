import { test } from 'node:test';
import { hashPassword } from 'better-auth/crypto';
import { eq } from 'drizzle-orm';

import { newId } from '../../support/database';
import { expect } from '../../support/expect';
import { cookieOf, email, password, post } from '../../support/session';

const { getDb } = await import('~/server/db/client');
const { credentials, recoveryCodes, users } = await import('~/server/db/schema');
const { accountRepository } = await import('~/server/repositories/accounts');

test('deletes the user with their password, and rejects a wrong one', async () => {
  const signedUp = await post('sign-up/email', { name: 'Ana', email: email(), password });
  expect(signedUp.status).toBe(200);
  const cookie = cookieOf(signedUp);
  const { user } = await signedUp.json();
  const account = { id: newId(), name: 'Banco', type: 'bank', initialBalance: 1000 };
  await accountRepository.create(user.id, account);

  const wrong = await post('delete-user', { password: 'otra-clave' }, cookie);
  expect((await wrong.json()).code).toBe('INVALID_PASSWORD');
  expect((await post('delete-user', { password }, cookie)).status).toBe(200);
  expect((await getDb().select().from(users).where(eq(users.id, user.id))).length).toBe(0);
});

test('signs in with the username, with or without capitals and accents', async () => {
  const signUp = (username: string) =>
    post('sign-up/email', { name: username, username, email: email(), password });
  const signIn = (username: string, key = password) =>
    post('sign-in/username', { username, password: key });

  expect((await signUp('José.Pérez')).status).toBe(200);
  expect((await signIn('jose.perez')).status).toBe(200);
  expect((await signIn('JOSÉ.pérez')).status).toBe(200);
  expect((await (await signIn('jose.perez', 'otra-clave')).json()).code).toBe(
    'INVALID_USERNAME_OR_PASSWORD',
  );
  expect((await (await signUp('jose.perez')).json()).code).toContain('USERNAME_IS_ALREADY_TAKEN');
  // It would be taken for an email.
  expect((await signUp('jose@perez')).status).toBe(400);
});

test('who registered with an email keeps signing in, and can choose a username', async () => {
  const address = email();
  await post('sign-up/email', { name: 'Luis', email: address, password });
  const signedIn = await post('sign-in/email', { email: address, password });
  expect(signedIn.status).toBe(200);
  expect((await post('update-user', { username: 'luis' }, cookieOf(signedIn))).status).toBe(200);
  expect((await post('sign-in/username', { username: 'Luis', password })).status).toBe(200);
  expect((await post('sign-in/email', { email: address, password })).status).toBe(200);
});

test('a recovery code changes a forgotten password, once', async () => {
  const username = 'marta';
  const next = 'otra-clave-nueva';
  const signedUp = await post('sign-up/email', {
    name: username,
    username,
    email: email(),
    password,
  });
  const cookie = cookieOf(signedUp);
  const { user } = await signedUp.json();
  const recover = (code: string, name = username) =>
    post('sign-in/recovery', { user: name, code, password: next });

  // Only for who is signed in and knows the password.
  expect((await post('recovery-code', { password })).status).toBe(401);
  const wrong = await post('recovery-code', { password: 'otra-clave' }, cookie);
  expect((await wrong.json()).code).toBe('INVALID_PASSWORD');
  const { code: replaced } = await (await post('recovery-code', { password }, cookie)).json();
  const { code } = await (await post('recovery-code', { password }, cookie)).json();
  const [saved] = await getDb()
    .select()
    .from(recoveryCodes)
    .where(eq(recoveryCodes.userId, user.id));
  expect(JSON.stringify(saved).includes(code.replaceAll('-', ''))).toBe(false);

  for (const [bad, name] of [[replaced], ['0000-0000-0000-0000'], [code, 'nadie']]) {
    expect((await (await recover(bad, name)).json()).code).toBe('INVALID_RECOVERY_CODE');
  }
  expect((await recover('corto')).status).toBe(400);
  expect((await post('sign-in/username', { username, password })).status).toBe(200);

  // Two at once: one wins. As someone would type it, in lower case and without hyphens.
  const typed = code.toLowerCase().replaceAll('-', '');
  const answers = await Promise.all([recover(typed, 'MARTA'), recover(typed)]);
  expect(answers.map(({ status }) => status).sort()).toEqual([200, 401]);
  const won = answers.find(({ status }) => status === 200) as Response;
  const fresh = cookieOf(won);
  const { code: another } = await won.json();
  expect(another === code).toBe(false);
  expect((await post('sign-in/username', { username, password })).status).toBe(401);
  expect((await post('sign-in/username', { username, password: next })).status).toBe(200);
  // The session it opens works, and those from before do not.
  expect((await post('recovery-code', { password: next }, cookie)).status).toBe(401);
  expect((await post('delete-user', { password: next }, fresh)).status).toBe(200);
  expect((await getDb().select().from(recoveryCodes)).length).toBe(0);
});

test('keeps in the account the day each month starts on', async () => {
  const signedUp = await post('sign-up/email', { name: 'Eva', email: email(), password });
  const { user } = await signedUp.json();
  expect(user.monthStart).toBe(1);
  const cookie = cookieOf(signedUp);
  const change = async (monthStart: unknown) =>
    (await post('update-user', { monthStart }, cookie)).status;
  expect(await change(25)).toBe(200);
  for (const wrong of [0, 32, 2.5, '7']) expect(await change(wrong)).toBe(400);
  const [saved] = await getDb().select().from(users).where(eq(users.id, user.id));
  expect(saved.monthStart).toBe(25);
});

test('rejects a name or a drawing that the app would never send', async () => {
  const signUp = (rest: object) =>
    post('sign-up/email', { name: 'Ana', email: email(), password, ...rest });
  expect((await signUp({ name: 'a'.repeat(61) })).status).toBe(400);
  expect((await signUp({ image: 'https://example.com/foto.png' })).status).toBe(400);

  const cookie = cookieOf(await signUp({}));
  expect((await post('update-user', { name: 'a'.repeat(5000) }, cookie)).status).toBe(400);
  const change = { name: 'Ana María', image: 'symbol:cat' };
  expect((await post('update-user', change, cookie)).status).toBe(200);
});

test('rejects a common password when it is new, and accepts it from who already had it', async () => {
  const common = 'Password123';
  const address = email();
  const codeOf = async (answer: Response) => (await answer.json()).code;
  const start = { name: 'Ana', email: address, password: common };
  expect(await codeOf(await post('sign-up/email', start))).toBe('COMMON_PASSWORD');
  expect((await getDb().select().from(users).where(eq(users.email, address))).length).toBe(0);

  const signedUp = await post('sign-up/email', { ...start, password });
  const { user } = await signedUp.clone().json();
  const change = { currentPassword: password, newPassword: common };
  const cookie = cookieOf(signedUp);
  expect(await codeOf(await post('change-password', change, cookie))).toBe('COMMON_PASSWORD');
  const recover = { user: address, code: '0000-0000-0000-0000', password: common };
  expect((await post('sign-in/recovery', recover)).status).toBe(400);

  // From before this rule.
  await getDb()
    .update(credentials)
    .set({ password: await hashPassword(common) })
    .where(eq(credentials.userId, user.id));
  expect((await post('sign-in/email', { email: address, password: common })).status).toBe(200);
});
