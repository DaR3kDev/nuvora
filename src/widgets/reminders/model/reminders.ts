import { type Account, nextDay } from '~/entities/account';
import { type Debt, leftOf } from '~/entities/debt';
import { nextDate, type Recurring } from '~/entities/recurring';
import { formatMonth, rangeOf, shiftMonth } from '~/shared/lib';
import type { ScheduledNotice } from '~/shared/notifications';

/** How many dates of each payment, in case the app is not opened in a while. */
const AHEAD = 3;
/** iOS keeps 64 at most. */
const LIMIT = 60;
const HOUR = 9;

/** At nine in the morning of the phone, some days before or after. */
function morningOf(day: string, offset = 0) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date + offset, HOUR);
}

const dayBefore = (day: string) => morningOf(day, -1);

/** The first ones, in order. */
export const inOrder = (reminders: ScheduledNotice[]) =>
  reminders.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, LIMIT);

/** The one before too: its notice arrives a while after this one starts. */
export const monthEndReminders = (month: string, now: Date): ScheduledNotice[] =>
  [shiftMonth(month, -1), month, shiftMonth(month, 1)]
    .map((one) => ({
      title: `Así te fue en ${formatMonth(one).split(' ')[0].toLowerCase()}`,
      body: 'Tu resumen del mes está listo.',
      face: 'party' as const,
      path: 'month-summary',
      date: morningOf(rangeOf(shiftMonth(one, 1))[0]),
    }))
    .filter(({ date }) => date > now);

/** What has to be paid, the day before. */
export function paymentReminders(
  { recurring, debts, accounts }: { recurring: Recurring[]; debts: Debt[]; accounts: Account[] },
  today: string,
  now: Date,
): ScheduledNotice[] {
  const dues = debts
    .filter((debt) => debt.dueDate !== null && leftOf(debt) > 0)
    .map(({ kind, person, dueDate }) => ({
      title: kind === 'owe' ? `Mañana vence tu deuda con ${person}` : `Mañana te paga ${person}`,
      body: 'Registra el abono en Deudas y préstamos.',
      face: 'hello' as const,
      path: 'debts',
      date: dayBefore(dueDate as string),
    }));
  const cards = accounts.flatMap(({ name, type, archived, paymentDay }) => {
    if (type !== 'card' || archived || paymentDay === null) return [];
    const dates = [nextDay(paymentDay, today)];
    while (dates.length < AHEAD) dates.push(nextDay(paymentDay, dates[dates.length - 1]));
    return dates.map((day) => ({
      title: `Mañana es el día de pago de ${name}`,
      body: 'Mira en Nuvora si te falta algo por pagar.',
      face: 'hello' as const,
      path: 'accounts',
      date: dayBefore(day),
    }));
  });
  const repeated = recurring
    .filter(({ type, active }) => type === 'expense' && active)
    .flatMap(({ note, categoryName, frequency, startDate, date }) => {
      const dates = [date];
      while (dates.length < AHEAD) {
        dates.push(nextDate(startDate, frequency, dates[dates.length - 1]));
      }
      return dates.map((day) => ({
        title: `Mañana: ${note || categoryName}`,
        body: 'Se anotará solo cuando abras Nuvora.',
        face: 'hello' as const,
        path: 'recurring',
        date: dayBefore(day),
      }));
    });
  return [...repeated, ...dues, ...cards].filter(({ date }) => date > now);
}
