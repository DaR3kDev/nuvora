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
const weekdays = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export const monthSchema = z
  .string()
  .regex(/^20\d{2}-(0[1-9]|1[0-2])$/, 'Usa el formato AAAA-MM para el mes.');

function toDay(date: Date) {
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

function dayBefore(day: string) {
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

export function currentMonth() {
  return today().slice(0, 7);
}

export function shiftMonth(month: string, delta: number) {
  const [year, number] = month.split('-').map(Number);
  return toDay(new Date(year, number - 1 + delta, 1)).slice(0, 7);
}

/** "2026-12" → "Diciembre 2026" */
export function formatMonth(month: string) {
  const [year, number] = month.split('-').map(Number);
  const name = months[number - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} ${year}`;
}

/** "2026-12-26" → "26 de diciembre de 2026" */
export function formatDate(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return `${date} de ${months[month - 1]} de ${year}`;
}

/** "2026-12-26" → "Hoy", "Ayer" or "vie 25 de diciembre", seen from `now`. Adds any other year. */
export function formatDay(day: string, now: string) {
  if (day === now) return 'Hoy';
  if (day === dayBefore(now)) return 'Ayer';
  const [year, month, date] = day.split('-').map(Number);
  const weekday = weekdays[new Date(year, month - 1, date).getDay()];
  const name = `${weekday} ${date} de ${months[month - 1]}`;
  return day.slice(0, 4) === now.slice(0, 4) ? name : `${name} de ${year}`;
}

/** Milliseconds since 1970 → "26 de diciembre, 14:05" */
export function formatMoment(time: number) {
  const date = new Date(time);
  const clock = [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, '0'));
  return `${date.getDate()} de ${months[date.getMonth()]}, ${clock.join(':')}`;
}
