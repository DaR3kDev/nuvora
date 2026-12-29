import { test } from 'node:test';

import { budgetProgress, budgetSchema, perDay } from '~/entities/budget/model/budget';

import { expect } from '../support/expect';

test('says how a budget is going', () => {
  const of = (spent: number) => {
    const { percent, near, exceeded, text } = budgetProgress({ limit: 100, spent }, String);
    return [percent, near, exceeded, text];
  };
  expect(of(0)).toEqual([0, false, false, 'Quedan 100']);
  expect(of(80)).toEqual([80, true, false, 'Quedan 20']);
  expect(of(100)).toEqual([100, true, false, 'Llegaste al tope']);
  expect(of(130)).toEqual([100, false, true, 'Te pasaste por 30']);
});

test('shares what is left among the days', () => {
  expect([perDay(100, 3), perDay(-5, 3), perDay(100, 0)]).toEqual([33, 0, 0]);
  expect(budgetSchema.safeParse({ limit: 0 }).success).toBe(false);
});
