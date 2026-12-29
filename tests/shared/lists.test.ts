import { test } from 'node:test';

import { countOf, newestFirst, toggled } from '~/shared/lib/lists';

import { expect } from '../support/expect';

test('counts, turns on and off, and sorts from the newest', () => {
  expect([countOf(1, 'día', 'días'), countOf(0, 'día', 'días')]).toEqual(['1 día', '0 días']);
  expect(toggled(['a', 'b'], 'a')).toEqual(['b']);
  expect(toggled(['b'], 'a')).toEqual(['b', 'a']);
  const days = [
    { id: 1, date: '2026-01-02' },
    { id: 2, date: '2026-12-01' },
    { id: 3, date: '2026-01-02' },
  ];
  // Those of the same day keep their order.
  expect(days.sort(newestFirst).map(({ id }) => id)).toEqual([2, 1, 3]);
});
