import assert from 'node:assert/strict';

/** The few comparisons the tests need. */
export const expect = (value: unknown) => ({
  toBe: (other: unknown) => assert.equal(value, other),
  toEqual: (other: unknown) => assert.deepEqual(value, other),
  toContain: (part: string) =>
    assert.ok(String(value).includes(part), `${value} no contiene ${part}`),
});

/** The message a rejected operation shows to the user. */
export const failure = (operation: Promise<unknown>) =>
  operation.then(
    () => 'no falló',
    (error: Error) => error.message,
  );
