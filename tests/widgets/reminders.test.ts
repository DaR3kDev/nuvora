import { test } from 'node:test';

import { budgetReminders } from '~/widgets/reminders/model/budgets';
import { dailyReminders, hoursOf } from '~/widgets/reminders/model/daily';
import { inOrder, monthEndReminders, paymentReminders } from '~/widgets/reminders/model/reminders';

import { expect } from '../support/expect';

const now = new Date(2026, 11, 29, 14, 30);
const daysFrom = (date: Date) =>
  // Adding zero turns -0 into 0.
  Math.round((new Date(date).setHours(0) - new Date(now).setHours(0, 30)) / 86_400_000) + 0;

test('spreads the notices of a day apart from the chosen hour', () => {
  for (const hour of [8, 12, 18, 20, 22]) {
    for (const times of [1, 2, 3] as const) {
      const hours = hoursOf(hour, times);
      expect(hours.length).toBe(times);
      expect(hours.includes(hour)).toBe(true);
      expect(hours.every((one, at) => at === 0 || one - hours[at - 1] >= 4)).toBe(true);
    }
  }
});

test('remembers today only if nothing was written down', () => {
  const today = (done: boolean) =>
    dailyReminders({ hour: 20, times: 3, streak: { days: 0, today: done } }, now).filter(
      ({ date }) => daysFrom(date) === 0,
    );
  // The ones of the morning already passed.
  expect(today(false).map(({ date }) => date.getHours())).toEqual([20]);
  expect(today(true)).toEqual([]);
});

test('changes what it says, and insists less and less', () => {
  const reminders = dailyReminders({ hour: 20, times: 3, streak: { days: 0, today: false } }, now);
  for (const [at, { title }] of reminders.entries()) {
    if (at > 0)
      expect(title === reminders[at - 1].title && daysFrom(reminders[at].date) < 7).toBe(false);
  }
  const faces = (day: number) =>
    reminders.filter(({ date }) => daysFrom(date) === day).map(({ face }) => face);
  expect(faces(1)).toEqual(['hello', 'hello', 'hello']);
  expect(faces(2)).toEqual(['waiting', 'waiting', 'waiting']);
  expect(faces(5)).toEqual(['asleep', 'asleep', 'asleep']);
  expect(faces(8)).toEqual([]);
  expect([10, 14, 21, 30].map((day) => faces(day).length)).toEqual([1, 1, 1, 1]);
});

test('warns of the end of a streak once, in the last notice of the day it would end', () => {
  const warned = (days: number, today: boolean) =>
    dailyReminders({ hour: 20, times: 3, streak: { days, today } }, now)
      .filter(({ title }) => title.includes('racha'))
      .map(({ title, path, date }) => [title, path, daysFrom(date), date.getHours()]);
  expect(warned(5, false)).toEqual([['No pierdas tu racha de 5 días', '', 0, 20]]);
  expect(warned(6, true)).toEqual([['No pierdas tu racha de 6 días', '', 1, 20]]);
  // One day is not a streak yet.
  expect(warned(1, true)).toEqual([]);
});

test('tells once that a budget is close, and once that it went over', () => {
  const budget = { id: 'mercado-1234', name: 'Mercado', limit: 100, spent: 79 };
  const tell = (spent: number, warnings = {}, at = now) =>
    budgetReminders([{ ...budget, spent }], '2026-12', warnings, at);
  expect(tell(79).reminders).toEqual([]);

  const close = tell(80);
  expect(close.reminders[0].title).toBe('Mercado va llegando a su tope');
  expect(close.reminders[0].date.getTime()).toBe(new Date(2026, 11, 30, 9).getTime());
  // Opening the app again leaves it at the same time, and not again once it was told.
  expect(tell(85, close.warnings, new Date(2026, 11, 29, 23)).reminders.length).toBe(1);
  const later = new Date(2026, 11, 30, 10);
  expect(tell(85, close.warnings, later).reminders).toEqual([]);
  expect(tell(101, close.warnings, later).reminders[0].title).toBe('Mercado pasó su tope');
  // Another month starts from zero.
  expect(budgetReminders([], '2027-01', close.warnings, later).warnings).toEqual({});
});

test('tells how the month went the morning after it ends', () => {
  const [first] = monthEndReminders('2026-12', now);
  expect([first.title, first.date.getTime()]).toEqual([
    'Así te fue en diciembre',
    new Date(2027, 0, 1, 9).getTime(),
  ]);
  // Who opens the app before nine that day still receives it.
  const early = new Date(2027, 0, 1, 7);
  expect(monthEndReminders('2027-01', early)[0].title).toBe('Así te fue en diciembre');
  const paid = monthEndReminders('2027-01~25', now)[0];
  expect(paid.date.getTime()).toBe(new Date(2027, 0, 25, 9).getTime());
});

test('keeps what iOS accepts, and what comes first', () => {
  const many = Array.from({ length: 80 }, (_, at) => ({
    title: String(at),
    body: '',
    face: 'hello' as const,
    path: '',
    date: new Date(2027, 0, 80 - at),
  }));
  const kept = inOrder(many);
  expect([kept.length, kept[0].title]).toEqual([60, '79']);
});

test('tells what has to be paid the day before, and nothing that is already paid', () => {
  type Data = Parameters<typeof paymentReminders>[0];
  const debt = { kind: 'owe', person: 'Luis', amount: 100, paid: 0, dueDate: '2026-12-31' };
  const card = { name: 'Visa', type: 'card', archived: false, paymentDay: 31 };
  const rent = {
    type: 'expense',
    active: true,
    note: '',
    categoryName: 'Vivienda',
    frequency: 'monthly',
    startDate: '2026-01-31',
    date: '2026-12-31',
  };
  const data = {
    debts: [
      debt,
      { ...debt, paid: 100 },
      { ...debt, dueDate: null },
      { ...debt, dueDate: '2026-12-29' },
    ],
    accounts: [card, { ...card, archived: true }, { ...card, paymentDay: null }],
    recurring: [rent, { ...rent, active: false }, { ...rent, type: 'income' }],
  } as unknown as Data;
  const told = paymentReminders(data, '2026-12-29', now).map(({ title, date }) => [
    title,
    date.toLocaleDateString('es-CO'),
  ]);
  expect(told).toEqual([
    ['Mañana: Vivienda', '30/12/2026'],
    ['Mañana: Vivienda', '30/1/2027'],
    // February does not have a 31.
    ['Mañana: Vivienda', '27/2/2027'],
    ['Mañana vence tu deuda con Luis', '30/12/2026'],
    ['Mañana es el día de pago de Visa', '30/12/2026'],
    ['Mañana es el día de pago de Visa', '30/1/2027'],
    ['Mañana es el día de pago de Visa', '27/2/2027'],
  ]);
});
