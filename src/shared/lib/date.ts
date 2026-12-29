import * as z from 'zod';

const months = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
const weekdays = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/**
 * A month is YYYY-MM, and YYYY-MM~DD for who starts it on another day, such as payday. The day goes
 * inside so that nothing can add up the same month with different days.
 */
export const monthSchema = z
  .string()
  .regex(
    /^20\d{2}-(0[1-9]|1[0-2])(~(0[2-9]|[12]\d|3[01]))?$/,
    'Usa el formato AAAA-MM para el mes.',
  );

/** Day of the month on which it starts. A short month uses its last one. */
export const monthStartSchema = z
  .int('Elige un día del 1 al 31.')
  .min(1, 'Elige un día del 1 al 31.')
  .max(31, 'Elige un día del 1 al 31.');

function readMonth(month: string) {
  const [name, start = '1'] = month.split('~');
  const [year, number] = name.split('-').map(Number);
  return { year, number, start: Number(start) };
}

/** Another month name with the same start, or the same name with another start. */
export const withStart = (month: string, start: number) =>
  start === 1 ? month.slice(0, 7) : `${month.slice(0, 7)}~${String(start).padStart(2, '0')}`;

/** The day of a moment, in the device's time zone. */
export function toDay(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Calendar day in the device's time zone, `offset` days from today, as YYYY-MM-DD. */
export function today(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toDay(date);
}

export function dayBefore(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return toDay(new Date(year, month - 1, date - 1));
}

export function isDay(value: string) {
  const match = /^(20\d{2})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  return toDay(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) === value;
}

/** The month of a moment, in the device's time zone. */
export const monthOf = (moment: Date) => toDay(moment).slice(0, 7);

export function shiftMonth(month: string, delta: number) {
  const { year, number, start } = readMonth(month);
  return withStart(toDay(new Date(year, number - 1 + delta, 1)), start);
}

/** Paid from the 16 on, the money is for the month that comes: it takes the name of that one. */
function firstDay(month: string) {
  const { year, number, start } = readMonth(month);
  const from = start > 15 ? number - 1 : number;
  const last = new Date(year, from, 0).getDate();
  return toDay(new Date(year, from - 1, Math.min(start, last)));
}

/** First and last day of a month. */
export const rangeOf = (month: string): [string, string] => [
  firstDay(month),
  dayBefore(firstDay(shiftMonth(month, 1))),
];

/** The month a day belongs to, when they start on `start`. */
export function monthAt(day: string, start: number) {
  const month = withStart(day, start);
  if (day < firstDay(month)) return shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  return day < firstDay(next) ? month : next;
}

/** Of a month, counting today. 0 for the ones that are not the current one. */
export function daysLeftIn(month: string, now: string) {
  const [first, last] = rangeOf(month);
  if (now < first || now > last) return 0;
  return (Date.parse(last) - Date.parse(now)) / 86_400_000 + 1;
}

/** "2026-12" → "Diciembre 2026" */
export function formatMonth(month: string) {
  const { year, number } = readMonth(month);
  const name = months[number - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} ${year}`;
}

/** "Del 25 de noviembre al 24 de diciembre", or nothing when it is a month of the calendar. */
export function formatRange(month: string) {
  if (readMonth(month).start === 1) return null;
  const [first, last] = rangeOf(month).map((day) => formatDayOfMonth(day, day));
  return `Del ${first} al ${last}`;
}

/** "2026-12-26" → "26 de diciembre de 2026" */
export function formatDate(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return `${date} de ${months[month - 1]} de ${year}`;
}

/** "2026-12-26" → "26 de diciembre", seen from `now`. Adds any other year. */
export function formatDayOfMonth(day: string, now: string) {
  const [month, date] = day.split('-').slice(1).map(Number);
  return day.slice(0, 4) === now.slice(0, 4) ? `${date} de ${months[month - 1]}` : formatDate(day);
}

/** The weeks of a month, from Monday to Sunday. The days of other months are `null`. */
export function monthGrid(month: string) {
  const [year, number] = month.split('-').map(Number);
  const before = (new Date(year, number - 1, 1).getDay() + 6) % 7;
  const count = new Date(year, number, 0).getDate();
  return Array.from({ length: Math.ceil((before + count) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const date = week * 7 + weekday - before + 1;
      return date < 1 || date > count ? null : `${month}-${String(date).padStart(2, '0')}`;
    }),
  );
}

/** "2026-12-26" → "Hoy", "Ayer" or "Viernes 25 de diciembre", seen from `now`. Adds any other year. */
export function formatDay(day: string, now: string) {
  if (day === now) return 'Hoy';
  if (day === dayBefore(now)) return 'Ayer';
  const name = formatWeekday(day);
  return day.slice(0, 4) === now.slice(0, 4) ? name : `${name} de ${day.slice(0, 4)}`;
}

/** "2026-12-25" → "Viernes 25 de diciembre". For what is read on another day, such as a widget. */
export function formatWeekday(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  const weekday = weekdays[new Date(year, month - 1, date).getDay()];
  return `${weekday} ${date} de ${months[month - 1]}`;
}

/** Milliseconds since 1970 → "26 de diciembre, 14:05" */
export function formatMoment(time: number) {
  const date = new Date(time);
  const clock = [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, '0'));
  return `${date.getDate()} de ${months[date.getMonth()]}, ${clock.join(':')}`;
}
