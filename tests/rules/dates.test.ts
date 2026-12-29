import { test } from 'node:test';

import {
  daysLeftIn,
  formatDay,
  formatMonth,
  formatRange,
  monthAt,
  monthSchema,
  rangeOf,
  shiftMonth,
} from '~/shared/lib/date';

import { expect } from '../support/expect';

const next = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);

test('every day belongs to one month, whatever day it starts on', () => {
  for (let start = 1; start <= 31; start++) {
    let before = monthAt('2023-12-31', start);
    for (let day = '2024-01-01'; day < '2028-03-02'; day = next(day)) {
      const month = monthAt(day, start);
      const [first, last] = rangeOf(month);
      expect(day >= first && day <= last && monthSchema.safeParse(month).success).toBe(true);
      // From one day to the next, the same month or the one that follows on its first day.
      expect(month).toBe(day === first ? shiftMonth(before, 1) : before);
      expect(next(last)).toBe(rangeOf(shiftMonth(month, 1))[0]);
      if (start === 1) expect(month).toBe(day.slice(0, 7));
      before = month;
    }
  }
});

test('names the month after the one the money is for', () => {
  const month = monthAt('2026-12-28', 25);
  expect(formatMonth(month)).toBe('Enero 2027');
  expect(formatRange(month)).toBe('Del 25 de diciembre al 24 de enero');
  expect(daysLeftIn(month, '2026-12-28')).toBe(28);
  expect(daysLeftIn(month, '2027-01-24')).toBe(1);
  expect(daysLeftIn(month, '2027-01-25')).toBe(0);
  expect(formatMonth(monthAt('2026-12-14', 15))).toBe('Noviembre 2026');
  expect(rangeOf('2027-03~31')).toEqual(['2027-02-28', '2027-03-30']);
  expect(formatRange('2026-12')).toBe(null);
  for (const bad of ['2026-12~01', '2026-12~32', '2026-12~5', '2026-12~', '2026-13~25']) {
    expect(monthSchema.safeParse(bad).success).toBe(false);
  }
});

test('writes the year of the days that are not from this one', () => {
  expect(formatDay('2026-12-25', '2026-12-27')).toBe('Viernes 25 de diciembre');
  expect(formatDay('2025-12-25', '2026-12-27')).toBe('Jueves 25 de diciembre de 2025');
  expect(formatDay('2026-12-31', '2027-01-01')).toBe('Ayer');
});
