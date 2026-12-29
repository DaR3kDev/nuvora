import { test } from 'node:test';

import { newId, newPocket, newUser } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { getSalaryMonth } = await import('~/server/reports/salary-month');
const { pocketRepository } = await import('~/server/repositories/pockets');
const { salaryPlanRepository } = await import('~/server/repositories/salary-plan');
const { bogotaToday } = await import('~/server/rules/today');

const part = (changes: object) => ({
  id: newId(),
  name: 'Gastos',
  percent: 50,
  kind: 'spend',
  categoryIds: [],
  pocketId: null,
  ...changes,
});

test('says how each part of the salary is going', async () => {
  const { userId, bank, category, spend } = await newUser();
  const pocketId = await newPocket(userId, bank);
  const today = bogotaToday();
  const needs = part({ categoryIds: [category('Mercado')] });
  const savings = part({ name: 'Ahorro', percent: 20, kind: 'save' });
  await salaryPlanRepository.save(userId, { salary: 1_000_000, parts: [needs, savings] });
  await spend(100_000, 'Mercado', today);
  await spend(30_000, 'Salud', today);
  const move = { toPocketId: pocketId, amount: 50_000, note: '' };
  await pocketRepository.move(userId, { ...move, id: newId(), type: 'deposit' });

  const month = await getSalaryMonth(userId, today.slice(0, 7));
  expect(month.parts.map(({ assigned, used }) => [assigned, used])).toEqual([
    [500_000, 100_000],
    // The only part to save counts the pockets that nobody asked for.
    [200_000, 50_000],
  ]);
  expect(month.unassigned.used).toBe(30_000);
});

test('replaces the whole plan, or nothing of it', async () => {
  const { userId, category } = await newUser();
  const other = await newUser();
  const first = part({ categoryIds: [category('Mercado')] });
  await salaryPlanRepository.save(userId, { salary: null, parts: [first] });
  const save = (one: object) =>
    failure(salaryPlanRepository.save(userId, { salary: null, parts: [one] }));
  expect(await save(part({ categoryIds: [other.category('Mercado')] }))).toContain('categorías');
  const hers = await newPocket(other.userId, other.bank);
  expect(await save(part({ kind: 'save', pocketId: hers }))).toContain('cajitas');
  // Nor can the part of someone else be taken by its id.
  expect(
    await failure(
      salaryPlanRepository.save(other.userId, {
        salary: null,
        parts: [{ ...first, categoryIds: [] }],
      }),
    ),
  ).toContain('No se pudo');
  const planOf = async () => (await getSalaryMonth(userId, '2026-05')).plan;
  expect((await planOf())?.parts.map(({ id, categoryIds }) => [id, categoryIds])).toEqual([
    [first.id, first.categoryIds],
  ]);

  await save(part({ name: 'Otra' }));
  expect((await planOf())?.parts.map(({ name, categoryIds }) => [name, categoryIds])).toEqual([
    ['Otra', []],
  ]);
  await salaryPlanRepository.remove(userId);
  expect(await planOf()).toBe(null);
});
