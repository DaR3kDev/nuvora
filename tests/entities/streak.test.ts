import { test } from 'node:test';

import { streakOf, withWaiting } from '~/entities/streak/model/streak';

import { expect } from '../support/expect';

test('counts the days in a row up to today, in any order', () => {
  const days = ['2026-12-28', '2026-12-29', '2026-12-27', '2026-12-29', '2026-12-25'];
  expect(streakOf(days, '2026-12-29')).toEqual({ days: 3, today: true });
});

test('is still alive until the day ends, and gone after it', () => {
  expect(streakOf(['2026-12-28', '2026-12-27'], '2026-12-29')).toEqual({ days: 2, today: false });
  expect(streakOf(['2026-12-27'], '2026-12-29')).toEqual({ days: 0, today: false });
  expect(streakOf([], '2026-12-29')).toEqual({ days: 0, today: false });
});

test('goes on through the end of a month and of a year', () => {
  const days = ['2028-02-28', '2028-02-29', '2028-03-01'];
  expect(streakOf(days, '2028-03-01').days).toBe(3);
  expect(streakOf(['2026-12-31', '2027-01-01'], '2027-01-01').days).toBe(2);
});

test('counts what waits for a connection, once', () => {
  expect(withWaiting({ days: 2, today: false }, true)).toEqual({ days: 3, today: true });
  expect(withWaiting({ days: 2, today: true }, true)).toEqual({ days: 2, today: true });
  expect(withWaiting({ days: 2, today: false }, false)).toEqual({ days: 2, today: false });
});
