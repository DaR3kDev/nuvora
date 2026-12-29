import type { DailyTimes } from '~/entities/reminders';
import type { Streak } from '~/entities/streak';
import type { ScheduledNotice } from '~/shared/notifications';

import { dailyMessage, streakMessage } from './messages';

/** Every day at first, and then less and less: whoever left does not need a daily one. */
const DAYS = 7;
const LATER = [10, 14, 21, 30];

const others = [13, 20, 18, 9, 16];
const APART = 4;

/** The chosen hour, and the others far enough from it. */
export function hoursOf(chosen: number, times: DailyTimes) {
  const hours = [chosen];
  for (const hour of others) {
    if (hours.length === times) break;
    if (hours.every((one) => Math.abs(one - hour) >= APART)) hours.push(hour);
  }
  return hours.sort((a, b) => a - b);
}

type Plan = {
  hour: number;
  times: DailyTimes;
  /** If something was written down today, there is nothing to remember until tomorrow. */
  streak: Streak;
};

/** They are planned again each time the app opens, so each one knows how long it has been. */
export function dailyReminders({ hour, times, streak }: Plan, now: Date): ScheduledNotice[] {
  const hours = hoursOf(hour, times);
  const at = (days: number, one: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, one);
  const first = Math.floor(at(0, 12).getTime() / 86_400_000);
  /** The day when the streak ends, and the last notice before it does. */
  const atRisk = (days: number, one: number) =>
    streak.days > 1 && days === (streak.today ? 1 : 0) && one === hours[hours.length - 1];
  const plan = (days: number, one: number, place: number) => ({
    ...dailyMessage(days, (first + days) * hours.length + place),
    path: 'transaction/new?type=expense',
    // On the first screen it is also possible to say that nothing was spent.
    ...(atRisk(days, one) && { ...streakMessage(streak.days), path: '' }),
    date: at(days, one),
  });
  const soon = Array.from({ length: DAYS }, (_, days) =>
    days === 0 && streak.today ? [] : hours.map((one, place) => plan(days, one, place)),
  ).flat();
  return [...soon, ...LATER.map((days) => plan(days, hour, 0))].filter(({ date }) => date > now);
}
