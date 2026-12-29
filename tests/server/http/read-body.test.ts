import { test } from 'node:test';

import { readBody } from '~/server/http/read-body';

import { expect } from '../../support/expect';

test('stops reading a request that is too big, even without its length', async () => {
  const body = (size: number) =>
    new Request('http://localhost:8081', {
      method: 'POST',
      duplex: 'half',
      body: new Blob(['ñ'.repeat(size)]).stream(),
    } as RequestInit);
  expect(await readBody(body(10), 20)).toBe('ñ'.repeat(10));
  expect(await readBody(body(11), 20)).toBe(null);
});
