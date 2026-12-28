import { type Account, nextDay } from '~/entities/account';
import { type Budget, budgetProgress } from '~/entities/budget';
import { type Debt, leftOf } from '~/entities/debt';
import type { WidgetTopic } from '~/entities/home-widgets';
import { goalPercent, type Pocket } from '~/entities/pocket';
import type { Recurring } from '~/entities/recurring';
import { partProgress, type SalaryMonth } from '~/entities/salary-plan';
import type { Summary } from '~/entities/summary';
import { dayBefore, formatMoment, formatMoney, formatMonth, formatWeekday } from '~/shared/lib';

/**
 * All a widget receives: texts that are ready to draw. The phone stores them outside the app's
 * secure storage, so they never include anything that is not on the widget. What is optional may be
 * missing in what an older version of the app left there.
 */
export type WidgetContent = {
  title: string;
  amount: string | null;
  note: string;
  /** How much of the money in the accounts is free. */
  share?: { percent: number; text: string } | null;
  lines: {
    name: string;
    /** On the right: only a figure, so that it fits next to the name. */
    detail: string;
    percent: number | null;
    /** Below, in smaller letters. */
    hint?: string | null;
    /** It went over what was planned, or it is late. */
    warns?: boolean;
    url: string;
  }[];
  /** Opened when the widget is tapped. */
  url: string;
  /** Opened by its button to write down an expense, in the widgets that have one. */
  addUrl?: string | null;
};

const titles: Record<WidgetTopic, string> = {
  balance: 'Libre para gastar',
  payments: 'Próximos pagos',
  salary: 'Reparto del salario',
  expenses: 'Gastos del mes',
  goals: 'Metas de ahorro',
  favorites: 'Cajitas favoritas',
};

const TOP_CATEGORIES = 3;
/** Every line makes the widget heavier to send to the home screen, and few of them fit. */
const MAX_LINES = 6;
const addUrl = 'nuvora://transaction/new?type=expense';
const pocketsUrl = 'nuvora://pockets';
const pocketUrl = ({ id }: Pocket) => `nuvora://pocket/${encodeURIComponent(id)}`;

function message(topic: WidgetTopic, note: string, url: string): WidgetContent {
  return { title: titles[topic], amount: null, note, lines: [], url };
}

export const signedOut = (topic: WidgetTopic) =>
  message(topic, 'Toca para entrar en Nuvora', 'nuvora://');

export const turnedOff = (topic: WidgetTopic) =>
  message(topic, 'Toca para elegir qué muestra', 'nuvora://widgets');

type Line = WidgetContent['lines'][number];

/** The first lines, and how many were left out. */
function fit(lines: Line[], url: string): Line[] {
  if (lines.length <= MAX_LINES) return lines;
  const shown = lines.slice(0, MAX_LINES - 1);
  const rest = { name: `Ver ${lines.length - shown.length} más`, detail: '' };
  return [...shown, { ...rest, percent: null, url }];
}

// `money` writes the amounts, so the widgets hide them when the app does.

const updated = (time: number) => `Al ${formatMoment(time)}`;

/** What is free, how much of the total it is, and then what each pocket holds. */
export function balanceContent(
  { balance, reserved }: Summary,
  pockets: Pocket[],
  time: number,
  money = formatMoney,
): WidgetContent {
  const free = balance - reserved;
  return {
    title: titles.balance,
    amount: money(free),
    note: updated(time),
    // Without pockets all of it is free, and there is nothing to compare.
    share:
      balance > 0 && reserved > 0
        ? {
            percent: Math.max(0, (free / balance) * 100),
            text: `De ${money(balance)} en tus cuentas`,
          }
        : null,
    lines: fit(
      pockets
        .filter(({ status }) => status !== 'archived')
        .sort((a, b) => b.balance - a.balance)
        .map((pocket) => ({
          name: pocket.name,
          detail: money(pocket.balance),
          percent: null,
          url: pocketUrl(pocket),
        })),
      pocketsUrl,
    ),
    url: 'nuvora://',
    addUrl,
  };
}

type Dues = { recurring: Recurring[]; debts: Debt[]; accounts: Account[] };

/**
 * What has to be paid, from the first one. With the date and not "mañana": the widget may be read
 * days after it was drawn.
 */
export function paymentsContent(
  { recurring, debts, accounts }: Dues,
  today: string,
  time: number,
  money = formatMoney,
): WidgetContent {
  const repeated = recurring
    .filter(({ type, active }) => type === 'expense' && active)
    .map(({ note, categoryName, amount, date }) => ({
      name: note || categoryName,
      detail: money(amount),
      day: date,
      url: 'nuvora://recurring',
    }));
  const owed = debts.flatMap((debt) => {
    const left = leftOf(debt);
    if (debt.kind !== 'owe' || debt.dueDate === null || left <= 0) return [];
    const url = `nuvora://debt/${encodeURIComponent(debt.id)}`;
    return [{ name: debt.person, detail: money(left), day: debt.dueDate, url }];
  });
  // Without a figure: how much to pay depends on every purchase, and its screen says it.
  const cards = accounts.flatMap(({ id, name, type, archived, balance, paymentDay }) => {
    if (type !== 'card' || archived || balance >= 0 || paymentDay === null) return [];
    const url = `nuvora://accounts/${encodeURIComponent(id)}`;
    return [{ name, detail: 'Tarjeta', day: nextDay(paymentDay, dayBefore(today)), url }];
  });
  const lines = [...repeated, ...owed, ...cards]
    .sort((a, b) => (a.day < b.day ? -1 : Number(a.day > b.day)))
    .map(({ day, ...line }) => {
      const late = day < today;
      const hint = `${late ? 'Venció el ' : ''}${late ? formatWeekday(day).toLowerCase() : formatWeekday(day)}`;
      return { ...line, percent: null, hint, warns: late };
    });
  if (lines.length === 0) {
    return message('payments', 'No tienes pagos con fecha', 'nuvora://recurring');
  }
  return {
    title: titles.payments,
    amount: null,
    note: updated(time),
    lines: fit(lines, 'nuvora://'),
    url: 'nuvora://',
  };
}

export function salaryContent(
  { plan, total, parts }: SalaryMonth,
  month: string,
  time: number,
  money = formatMoney,
): WidgetContent {
  if (!plan) return message('salary', 'Toca para repartir tu salario', 'nuvora://salary/edit');
  if (total === 0) {
    const note = 'Toca para escribir tu salario';
    return message('salary', note, 'nuvora://salary/edit');
  }
  const url = 'nuvora://salary';
  return {
    title: `Reparto de ${formatMonth(month).toLowerCase()}`,
    amount: null,
    note: updated(time),
    lines: fit(
      parts.map((part) => {
        const { percent, exceeded, text } = partProgress(part, money);
        return {
          name: part.name,
          detail: money(part.assigned),
          percent,
          hint: text,
          warns: exceeded,
          url,
        };
      }),
      url,
    ),
    url,
  };
}

/** What was spent and, in the categories that have a budget, what is left of it. */
export function expensesContent(
  { expense, expensesByCategory }: Summary,
  budgets: Budget[],
  month: string,
  time: number,
  money = formatMoney,
): WidgetContent {
  const url = 'nuvora://transactions';
  return {
    title: `Gastos de ${formatMonth(month).toLowerCase()}`,
    amount: money(expense),
    note: updated(time),
    lines: expensesByCategory.slice(0, TOP_CATEGORIES).map(({ id, name, total }) => {
      const budget = budgets.find((one) => one.id === id);
      const progress = budget && budgetProgress(budget, money);
      return {
        name,
        detail: money(total),
        percent: progress?.percent ?? null,
        hint: progress?.text,
        warns: progress?.exceeded,
        url,
      };
    }),
    url,
    addUrl,
  };
}

export function goalsContent(pockets: Pocket[], time: number, money = formatMoney): WidgetContent {
  const lines = pockets.flatMap((pocket) => {
    const { name, balance, goalAmount, status } = pocket;
    if (goalAmount === null || (status !== 'active' && status !== 'paused')) return [];
    const percent = goalPercent(balance, goalAmount);
    const hint = `${money(balance)} de ${money(goalAmount)}`;
    return [{ name, detail: `${percent} %`, percent, hint, url: pocketUrl(pocket) }];
  });
  if (lines.length === 0) return message('goals', 'Aún no tienes cajitas con meta', pocketsUrl);
  return {
    title: titles.goals,
    amount: null,
    note: updated(time),
    lines: fit(lines, pocketsUrl),
    url: pocketsUrl,
  };
}

export function favoritesContent(
  pockets: Pocket[],
  favoriteIds: string[],
  time: number,
  money = formatMoney,
): WidgetContent {
  const lines = pockets
    .filter(({ id, status }) => favoriteIds.includes(id) && status !== 'archived')
    .map((pocket) => ({
      name: pocket.name,
      detail: money(pocket.balance),
      percent: null,
      url: pocketUrl(pocket),
    }));
  if (lines.length === 0) {
    return message('favorites', 'Toca para elegir tus cajitas', 'nuvora://widgets');
  }
  return {
    title: titles.favorites,
    amount: null,
    note: updated(time),
    lines: fit(lines, pocketsUrl),
    url: pocketsUrl,
  };
}
