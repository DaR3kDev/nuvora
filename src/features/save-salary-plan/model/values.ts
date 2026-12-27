import { randomUUID } from 'expo-crypto';

import type { Category } from '~/entities/category';
import type { SalaryPart, SalaryPlan, salaryTemplates } from '~/entities/salary-plan';
import { formatPercent, parsePercent } from '~/shared/lib';

/** A part while it is being written: its percentage is still text. */
export type PartValues = Omit<SalaryPart, 'percent'> & { percent: string };
export type PlanValues = { salary: number; parts: PartValues[] };

export const newPart = (): PartValues => ({
  id: randomUUID(),
  name: '',
  percent: '',
  kind: 'spend',
  categoryIds: [],
  pocketId: null,
});

export const fromPlan = ({ salary, parts }: SalaryPlan): PlanValues => ({
  salary: salary ?? 0,
  parts: parts.map((part) => ({ ...part, percent: formatPercent(part.percent) })),
});

/** Text that is not a number is left for the schema to reject. */
export const toPlan = ({ salary, parts }: PlanValues): SalaryPlan => ({
  salary: salary || null,
  parts: parts.map((part) => ({ ...part, percent: parsePercent(part.percent) })),
});

export const fromTemplate = (
  template: (typeof salaryTemplates)[number],
  categories: Category[],
): PartValues[] =>
  template.parts.map(({ name, percent, kind, categories: names }) => ({
    ...newPart(),
    name,
    percent: formatPercent(percent),
    kind,
    categoryIds: categories
      .filter((category) => names.includes(category.name))
      .map((category) => category.id),
  }));
