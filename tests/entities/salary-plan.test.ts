import { test } from 'node:test';

import {
  type PartStatus,
  partProgress,
  salaryPlanSchema,
  splitSalary,
} from '~/entities/salary-plan/model/salary-plan';
import { salaryTemplates } from '~/entities/salary-plan/model/templates';

import { expect } from '../support/expect';

const part = (changes: object = {}) => ({
  id: crypto.randomUUID(),
  name: crypto.randomUUID().slice(0, 8),
  percent: 50,
  kind: 'spend',
  categoryIds: [],
  pocketId: null,
  ...changes,
});
const problem = (...parts: object[]) =>
  salaryPlanSchema.safeParse({ salary: null, parts }).error?.issues[0].message ?? '';

test('shares out every peso when the parts add up to 100', () => {
  for (const total of [1, 99, 1_423_501, 999_999_999_999]) {
    const amounts = splitSalary(total, [33.33, 33.33, 33.34]);
    expect(amounts.reduce((sum, amount) => sum + amount, 0)).toBe(total);
  }
  expect(splitSalary(1000, [50, 30])).toEqual([500, 300]);
  expect(splitSalary(1000, [])).toEqual([]);
});

test('says what the parts get wrong together', () => {
  expect(problem(part(), part())).toBe('');
  expect(problem(part(), part({ percent: 50.01 }))).toContain('100,01 %');
  expect(problem(part({ name: 'Casa' }), part({ name: 'casa' }))).toContain('mismo nombre');
  expect(problem(part({ categoryIds: ['a'] }), part({ categoryIds: ['a'] }))).toContain(
    'categoría',
  );
  const saving = { kind: 'save', pocketId: 'p' };
  expect(problem(part(saving), part(saving))).toContain('cajita');
});

test('only savings count the money of a pocket', () => {
  const { parts } = salaryPlanSchema.parse({ salary: 10, parts: [part({ pocketId: 'p' })] });
  expect(parts[0].pocketId).toBe(null);
});

test('says how each part is going', () => {
  const of = (kind: PartStatus['kind'], assigned: number, used: number) =>
    partProgress({ id: '', name: '', kind, assigned, used, pocketed: 0, categories: [] }, String);
  expect(of('spend', 100, 130)).toEqual({
    percent: 100,
    exceeded: true,
    text: 'Te pasaste por 30',
  });
  expect(of('save', 100, 130)).toEqual({ percent: 100, exceeded: false, text: 'Meta cumplida' });
  expect(of('save', 100, 40).text).toBe('Faltan 60');
  expect(of('spend', 0, 0)).toEqual({ percent: 0, exceeded: false, text: 'Sin dinero asignado' });
});

test('every template is a plan that can be saved', () => {
  for (const { parts } of salaryTemplates.filter((template) => template.parts.length > 0)) {
    expect(problem(...parts.map((one) => part(one)))).toBe('');
    expect(parts.reduce((sum, { percent }) => sum + percent, 0)).toBe(100);
  }
});
