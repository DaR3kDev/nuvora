import * as z from 'zod';
import { dayBefore } from '~/shared/lib/date';
import { daySchema } from '~/shared/lib/fields';

/** Days in a row with something written down. */
export type Streak = {
  days: number;
  /** Whether today is one of them. Without it, the streak lasts until midnight. */
  today: boolean;
};

export const quietDaySchema = z.object({ date: daySchema });

/** `written` are the days with something, in any order. */
export function streakOf(written: Iterable<string>, today: string): Streak {
  const all = new Set(written);
  const done = all.has(today);
  let days = 0;
  for (let day = done ? today : dayBefore(today); all.has(day); day = dayBefore(day)) days += 1;
  return { days, today: done };
}

/** With something of today that waits on the phone for a connection. */
export const withWaiting = (streak: Streak, waiting: boolean): Streak =>
  waiting && !streak.today ? { days: streak.days + 1, today: true } : streak;
