import type { Frequency } from './recurring';

const DAY = 24 * 60 * 60 * 1000;
const pad = (value: number) => String(value).padStart(2, '0');
const toTime = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** A day of a month, or its last one when the month is shorter. `month` may go past 12. */
function dayOf(year: number, month: number, day: number) {
  const last = new Date(Date.UTC(year, month, 0));
  const date = Math.min(day, last.getUTCDate());
  return `${last.getUTCFullYear()}-${pad(last.getUTCMonth() + 1)}-${pad(date)}`;
}

/**
 * The first date after `after` of something that started on `start`. Counting from the start keeps a
 * 31 as the end of every month, instead of moving to the 28 after February. Dates are YYYY-MM-DD.
 */
export function nextDate(start: string, frequency: Frequency, after: string) {
  if (start > after) return start;
  const [, startMonth, startDay] = start.split('-').map(Number);
  const [year, month] = after.split('-').map(Number);
  if (frequency === 'weekly') {
    const weeks = Math.floor((toTime(after) - toTime(start)) / (7 * DAY)) + 1;
    return new Date(toTime(start) + weeks * 7 * DAY).toISOString().slice(0, 10);
  }
  const candidates = {
    // How salaries are paid in Colombia: the 15th and the last day.
    fortnight: [dayOf(year, month, 15), dayOf(year, month, 31), dayOf(year, month + 1, 15)],
    monthly: [dayOf(year, month, startDay), dayOf(year, month + 1, startDay)],
    yearly: [dayOf(year, startMonth, startDay), dayOf(year + 1, startMonth, startDay)],
  }[frequency];
  return candidates.find((date) => date > after) as string;
}
