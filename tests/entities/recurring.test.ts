import { test } from 'node:test';

import { nextDate } from '~/entities/recurring/model/next-date';

import { expect } from '../support/expect';

test('finds the next date of each frequency', () => {
  const walk = (start: string, frequency: Parameters<typeof nextDate>[1], times: number) => {
    const dates = [start];
    while (dates.length <= times) dates.push(nextDate(start, frequency, dates.at(-1) as string));
    return dates.slice(1);
  };
  expect(walk('2026-12-28', 'weekly', 2)).toEqual(['2027-01-04', '2027-01-11']);
  expect(walk('2028-02-10', 'fortnight', 3)).toEqual(['2028-02-15', '2028-02-29', '2028-03-15']);
  expect(walk('2026-12-31', 'monthly', 3)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
  expect(walk('2028-02-29', 'yearly', 4)).toEqual([
    '2029-02-28',
    '2030-02-28',
    '2031-02-28',
    '2032-02-29',
  ]);
});
