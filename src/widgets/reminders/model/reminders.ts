import { type Account, nextDay } from '~/entities/account';
import { type Debt, leftOf } from '~/entities/debt';
import { nextDate, type Recurring } from '~/entities/recurring';
import type { Reminder, ReminderSettings } from '~/entities/reminders';

/** How many dates of each payment, in case the app is not opened in a while. */
const AHEAD = 3;
/** iOS keeps 64 at most. */
const LIMIT = 50;
const HOUR = 9;

/** The day before, at nine in the morning of the phone. */
function dayBefore(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date - 1, HOUR);
}

export function toReminders(
  { payments, daily }: ReminderSettings,
  { recurring, debts, accounts }: { recurring: Recurring[]; debts: Debt[]; accounts: Account[] },
  today: string,
  now: Date,
): Reminder[] {
  const reminders: Reminder[] = [];
  if (daily !== null) {
    reminders.push({
      title: '¿Gastaste algo hoy?',
      body: 'Anótalo ahora, mientras lo recuerdas.',
      hour: daily,
    });
  }
  if (!payments) return reminders;
  const dues = debts
    .filter((debt) => debt.dueDate !== null && leftOf(debt) > 0)
    .map(({ kind, person, dueDate }) => ({
      title: kind === 'owe' ? `Mañana vence tu deuda con ${person}` : `Mañana te paga ${person}`,
      body: 'Registra el abono en Deudas y préstamos.',
      date: dayBefore(dueDate as string),
    }));
  const cards = accounts.flatMap(({ name, type, archived, paymentDay }) => {
    if (type !== 'card' || archived || paymentDay === null) return [];
    const dates = [nextDay(paymentDay, today)];
    while (dates.length < AHEAD) dates.push(nextDay(paymentDay, dates[dates.length - 1]));
    return dates.map((day) => ({
      title: `Mañana es el día de pago de ${name}`,
      body: 'Mira en Nuvora si te falta algo por pagar.',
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
        date: dayBefore(day),
      }));
    });
  const upcoming = [...repeated, ...dues, ...cards]
    .filter((reminder) => reminder.date > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  return [...reminders, ...upcoming].slice(0, LIMIT);
}
