import type { ImportedRow } from '~/entities/transaction';
import { isDay } from '~/shared/lib/date';
import { MAX_AMOUNT } from '~/shared/lib/money';

import { type Columns, fold, type Table } from './read-table';

type MovementType = 'income' | 'expense';

/** Whole pesos with their sign, or `null`. Reads "$ 1.234.567,89", "1,234,567.89" and "(5.000)". */
export function readAmount(text: string) {
  const digits = text.replace(/[^\d.,]/g, '');
  if (!/\d/.test(digits)) return null;
  // Only one or two digits after the last mark are cents. Three are thousands.
  const [, whole, cents = ''] = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(digits) ?? [];
  const amount = Math.round(Number(`${whole.replace(/\D/g, '') || 0}.${cents || 0}`));
  const negative = /^\s*\(.*\)\s*$/.test(text) || /^[^\d]*[-−]|[-−]\s*$/.test(text);
  return negative && amount !== 0 ? -amount : amount;
}

/** Numbers of a date and the order they come in: the year first or last. */
function dateParts(text: string) {
  const joined = /^(\d{4})(\d{2})(\d{2})$/.exec(text.trim());
  const first = joined ?? /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(text.trim());
  if (first) return { year: first[1], a: first[2], b: first[3], yearFirst: true };
  const last = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(text.trim());
  if (last) return { year: last[3].padStart(4, '20'), a: last[1], b: last[2], yearFirst: false };
  return null;
}

/** YYYY-MM-DD, or `null`. In Colombia the day goes before the month. */
export function readDay(text: string, monthFirst = false) {
  const parts = dateParts(text);
  if (!parts) return null;
  const { year, a, b, yearFirst } = parts;
  const [month, day] = yearFirst || monthFirst ? [a, b] : [b, a];
  const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isDay(date) ? date : null;
}

/** A whole file writes its dates the same way, so one "01/25/2026" tells about all of them. */
function writesMonthFirst(dates: string[]) {
  const parts = dates.map(dateParts).filter((one) => one && !one.yearFirst);
  return parts.some((one) => Number(one?.b) > 12) && !parts.some((one) => Number(one?.a) > 12);
}

function readType(text: string): MovementType | null {
  const word = fold(text);
  // Of the file that Nuvora downloads: they move money, but are neither one nor the other.
  if (/cajita|^abono (pagado|recibido)|^prestamo|^transferencia/.test(word)) return null;
  if (/^(ingreso|credito|abono|entrada|deposito|income|credit|cr?$)/.test(word)) return 'income';
  if (/^(gasto|egreso|debito|cargo|salida|retiro|compra|expense|debit|db?$)/.test(word))
    return 'expense';
  return null;
}

export type Choices = {
  /** For the rows that do not name one of the user's. */
  accountId: string;
  expenseCategoryId: string;
  incomeCategoryId: string;
  /** What amounts without a sign are, when nothing else in the file says it. */
  unsigned: MovementType;
};

type Named = { id: string; name: string };
type Known = { accounts: Named[]; categories: (Named & { type: MovementType })[] };

export type Plan = {
  rows: ImportedRow[];
  /** Why some rows are left out, and how many for each reason. */
  skipped: Map<string, number>;
  /** Types with rows whose category is still to be chosen or was chosen for them. */
  uncategorized: Set<MovementType>;
  /** Whether some row does not name its account. */
  needsAccount: boolean;
  /** Whether the file does not say what is an income and what an expense. */
  isUnsigned: boolean;
};

const byName = <T extends Named>(items: T[], name: string) =>
  name ? items.find((item) => fold(item.name) === fold(name)) : undefined;

export function toMovements(table: Table, columns: Columns, known: Known, choices: Choices): Plan {
  const cell = (row: string[], field: keyof Columns) => {
    const at = columns[field];
    return at === undefined ? '' : (row[at] ?? '');
  };
  const monthFirst = writesMonthFirst(table.rows.map((row) => cell(row, 'date')));
  const isUnsigned =
    columns.type === undefined &&
    columns.debit === undefined &&
    columns.credit === undefined &&
    !table.rows.some((row) => (readAmount(cell(row, 'amount')) ?? 0) < 0);
  const plan: Plan = {
    rows: [],
    skipped: new Map(),
    uncategorized: new Set(),
    needsAccount: false,
    isUnsigned,
  };
  const skip = (reason: string) => plan.skipped.set(reason, (plan.skipped.get(reason) ?? 0) + 1);
  const seen = new Map<string, number>();

  function readMoney(row: string[]): { amount: number; type: MovementType } | string {
    const [debit, credit] = [readAmount(cell(row, 'debit')), readAmount(cell(row, 'credit'))];
    if (debit) return { amount: Math.abs(debit), type: 'expense' };
    if (credit) return { amount: Math.abs(credit), type: 'income' };
    const amount = readAmount(cell(row, 'amount'));
    if (!amount) return 'Sin un valor que se pueda leer';
    if (columns.type !== undefined) {
      const type = readType(cell(row, 'type'));
      // Transfers and pockets of the file that Nuvora itself downloads.
      return type ? { amount: Math.abs(amount), type } : 'No dice si es un gasto o un ingreso';
    }
    if (isUnsigned) return { amount, type: choices.unsigned };
    return { amount: Math.abs(amount), type: amount < 0 ? 'expense' : 'income' };
  }

  for (const row of table.rows) {
    const date = readDay(cell(row, 'date'), monthFirst);
    if (!date) {
      skip('Sin una fecha que se pueda leer');
      continue;
    }
    const money = readMoney(row);
    if (typeof money === 'string') {
      skip(money);
      continue;
    }
    const { amount, type } = money;
    if (amount > MAX_AMOUNT) {
      skip('El valor es demasiado grande');
      continue;
    }
    const account = byName(known.accounts, cell(row, 'account'));
    if (!account) plan.needsAccount = true;
    const ofType = known.categories.filter((category) => category.type === type);
    const category = byName(ofType, cell(row, 'category'));
    if (!category) plan.uncategorized.add(type);
    // The mark that keeps spreadsheets from running a text as a formula.
    const note = cell(row, 'note')
      .replace(/^'(?=[=+\-@])/, '')
      .replace(/\s+/g, ' ')
      .slice(0, 120)
      .trim();
    const movement = {
      type,
      amount,
      date,
      note,
      accountId: account?.id ?? choices.accountId,
      categoryId:
        category?.id ?? (type === 'expense' ? choices.expenseCategoryId : choices.incomeCategoryId),
    };
    const key = JSON.stringify([type, amount, date, note, movement.accountId]);
    const copy = seen.get(key) ?? 0;
    seen.set(key, copy + 1);
    plan.rows.push({ ...movement, copy });
  }
  return plan;
}
