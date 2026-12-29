import { test } from 'node:test';

import { monthStory } from '~/pages/month-summary/model/story';
import { formatMoney } from '~/shared/lib/money';

import { expect } from '../support/expect';

const spent = (name: string, total: number) => ({ id: name, name, icon: 'cart' as const, total });
const tell = (income: number, categories: [string, number][], more = {}) =>
  monthStory(
    {
      summary: {
        income,
        expense: categories.reduce((sum, [, total]) => sum + total, 0),
        expensesByCategory: categories.map(([name, total]) => spent(name, total)),
      } as never,
      before: { expense: 0 },
      beforeName: 'noviembre',
      budgets: [],
      ...more,
    },
    formatMoney,
  );

test('tells a month in plain sentences', () => {
  const story = tell(
    1_000_000,
    [
      ['Mercado', 400_000],
      ['Bus', 350_000],
    ],
    {
      before: { expense: 800_000 },
      budgets: [
        { limit: 500_000, spent: 400_000 },
        { limit: 100, spent: 101 },
      ],
    },
  );
  expect([story?.left, story?.good]).toEqual([250_000, true]);
  expect(story?.sentences).toEqual([
    'De cada 100 pesos que entraron, te quedaron 25.',
    `Lo que más pesó fue Mercado: ${formatMoney(400_000)}, 5 de cada 10 pesos.`,
    `Gastaste ${formatMoney(50_000)} menos que en noviembre.`,
    'Cumpliste 1 de 2 presupuestos.',
  ]);
});

test('tells a month that ended badly, and one with a single category', () => {
  const story = tell(100, [['Mercado', 300]]);
  expect([story?.left, story?.good]).toEqual([-200, false]);
  expect(story?.sentences).toEqual([`Lo que más pesó fue Mercado: ${formatMoney(300)}.`]);
});

test('has nothing to tell of an empty month', () => {
  expect(tell(0, [])).toBe(null);
});
