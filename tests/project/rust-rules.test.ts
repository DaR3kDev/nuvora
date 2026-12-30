import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { accountSchema } from '~/entities/account/model/account';
import { goalPercent, pocketSchema } from '~/entities/pocket/model/pocket';
import { transactionSchema } from '~/entities/transaction/model/transaction';
import { transferSchema } from '~/entities/transfer/model/transfer';
import {
  formatDay,
  formatMonth,
  formatRange,
  monthAt,
  rangeOf,
  shiftMonth,
} from '~/shared/lib/date';
import { formatMoney, readMoney } from '~/shared/lib/money';
import { formatPercent, parsePercent, shareOf } from '~/shared/lib/percent';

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
  movement: check(transactionSchema, { type: 'expense' }),
  transfer: check(transferSchema, {}),
  account: check(accountSchema, { type: 'card' }),
  pocket: check(pocketSchema, noPlan),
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
