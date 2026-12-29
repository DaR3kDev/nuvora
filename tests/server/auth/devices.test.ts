import { test } from 'node:test';

import { expect } from '../../support/expect';
import { cookieOf, email, password, post } from '../../support/session';

const { DELETE: closeOthers, GET } = await import('~/app/api/devices/index+api');
const { DELETE: close } = await import('~/app/api/devices/[id]+api');
type Device = import('~/entities/session/model/device').Device;

const ask = (cookie: string, method = 'GET') =>
  new Request('http://localhost:8081/api/devices', { method, headers: { cookie } });

/** Someone who is signed in on three devices. */
async function threeDevices() {
  const address = email();
  const first = cookieOf(await post('sign-up/email', { name: 'Ana', email: address, password }));
  const signIn = async () => cookieOf(await post('sign-in/email', { email: address, password }));
  return [first, await signIn(), await signIn()];
}
const list = async (cookie: string): Promise<Device[]> => (await GET(ask(cookie))).json();

test('lists where someone is signed in, without the key of any session', async () => {
  const [here] = await threeDevices();
  const answer = await GET(ask(here));
  const text = await answer.text();
  const devices: Device[] = JSON.parse(text);
  expect(devices.map(({ current }) => current)).toEqual([true, false, false]);
  expect(Object.keys(devices[0]).sort()).toEqual([
    ...['current', 'id', 'isApp', 'lastUsed', 'name', 'since'],
  ]);
  expect((await post('list-sessions', {}, here)).status).toBe(404);
});

test('closes another device, which can no longer see the list or change anything', async () => {
  const [here, lost] = await threeDevices();
  const own = (await list(lost)).find(({ current }) => current);
  const id = own?.id ?? '';
  expect((await close(ask(here, 'DELETE'), { id })).status).toBe(200);
  expect((await list(here)).length).toBe(2);
  expect((await GET(ask(lost))).status).toBe(401);
  expect((await closeOthers(ask(lost, 'DELETE'))).status).toBe(401);
  expect((await close(ask(here, 'DELETE'), { id })).status).toBe(404);
});

test('does not close the device that asks', async () => {
  const [here] = await threeDevices();
  const [{ id }] = await list(here);
  expect((await close(ask(here, 'DELETE'), { id })).status).toBe(400);
  expect((await closeOthers(ask(here, 'DELETE'))).status).toBe(200);
  expect((await list(here)).map((device) => device.id)).toEqual([id]);
});

test("nobody closes someone else's device", async () => {
  const [[ana], [luis]] = [await threeDevices(), await threeDevices()];
  const [{ id }] = await list(ana);
  expect((await close(ask(luis, 'DELETE'), { id })).status).toBe(404);
  expect((await closeOthers(ask(luis, 'DELETE'))).status).toBe(200);
  expect((await list(ana)).length).toBe(3);
});
