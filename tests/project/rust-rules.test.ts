import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { accountSchema } from '~/entities/account/model/account';
import { nextDay } from '~/entities/account/model/card';
import { budgetSchema } from '~/entities/budget/model/budget';
import { categorySchema } from '~/entities/category/model/category';
import { suggestIcon } from '~/entities/category/model/suggest-icon';
import { debtSchema } from '~/entities/debt/model/debt';
import { goalPercent, pocketSchema } from '~/entities/pocket/model/pocket';
import { nextDate } from '~/entities/recurring/model/next-date';
import { salaryPlanSchema, splitSalary } from '~/entities/salary-plan/model/salary-plan';
import { transactionSchema } from '~/entities/transaction/model/transaction';
import { transferSchema } from '~/entities/transfer/model/transfer';
import {
  daysLeftIn,
  formatDay,
  formatDayOfMonth,
  formatMonth,
  formatRange,
  monthAt,
  rangeOf,
  shiftMonth,
} from '~/shared/lib/date';
import { formatMoney, readMoney } from '~/shared/lib/money';
import { formatPercent, parsePercent, shareOf, sumPercents } from '~/shared/lib/percent';

import { expect } from '../support/expect';

type Schema = { safeParse: (value: unknown) => { error?: { issues: { message: string }[] } } };
type Fields = Record<string, unknown>;

/** The first thing to correct, which is the one the app shows. */
const check = (schema: Schema, more: Fields) => (fields: Fields) =>
  schema.safeParse({ ...more, ...fields }).error?.issues[0].message ?? null;

const noPlan = {
  description: '',
  deadline: null,
  autoAmount: null,
  autoDay: null,
  incomePercent: 0,
};

const rules = {
  formatMoney,
  readMoney,
  monthAt,
  shiftMonth,
  rangeOf,
  formatMonth,
  formatRange,
  formatDay,
  parsePercent: (text: string) => {
    const percent = parsePercent(text);
    return Number.isNaN(percent) ? null : percent;
  },
  formatPercent,
  shareOf,
  goalPercent,
  daysLeft: daysLeftIn,
  formatDayOfMonth,
  suggestIcon: (name: string) => suggestIcon(name) ?? null,
  sumPercents,
  splitSalary,
  category: check(categorySchema, { type: 'expense', icon: 'other' }),
  budget: check(budgetSchema, {}),
  debt: check(debtSchema, { kind: 'owe', accountId: null }),
  plan: (names: string[], percents: (number | null)[]) =>
    check(salaryPlanSchema, { salary: null })({
      parts: names.map((name, index) => ({
        id: randomUUID(),
        name,
        percent: percents[index] ?? Number.NaN,
        kind: 'spend',
        categoryIds: [],
        pocketId: null,
      })),
    }),
  movement: check(transactionSchema, { type: 'expense' }),
  transfer: check(transferSchema, {}),
  account: check(accountSchema, { type: 'card' }),
  pocket: check(pocketSchema, noPlan),
  nextDate,
  nextDay,
} as unknown as Record<string, (...input: unknown[]) => unknown>;

/** The rules of the Android app are in Rust. It answers to these same cases in its own tests. */
test('the rules in Rust and the ones of the server have the same cases', () => {
  const cases: Record<string, [unknown[], unknown][]> = JSON.parse(
    readFileSync('rust/rules/tests/cases.json', 'utf8'),
  );
  expect(Object.keys(cases)).toEqual(Object.keys(rules));
  for (const [rule, list] of Object.entries(cases)) {
    for (const [input, expected] of list) expect(rules[rule](...input)).toEqual(expected);
  }
});
