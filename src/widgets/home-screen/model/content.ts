import type { WidgetTopic } from '~/entities/home-widgets';
import { goalPercent, type Pocket } from '~/entities/pocket';
import { partProgress, type SalaryMonth } from '~/entities/salary-plan';
import type { Summary } from '~/entities/summary';
import { formatMoment, formatMoney, formatMonth } from '~/shared/lib';

/**
 * All a widget receives: texts that are ready to draw. The phone stores them outside the app's
 * secure storage, so they never include anything that is not on the widget.
 */
export type WidgetContent = {
  title: string;
  amount: string | null;
  note: string;
  lines: { name: string; detail: string; percent: number | null; url: string }[];
  /** Opened when the widget is tapped. */
  url: string;
};

const titles: Record<WidgetTopic, string> = {
  balance: 'Saldo disponible',
  salary: 'Reparto del salario',
  expenses: 'Gastos del mes',
  goals: 'Metas de ahorro',
  favorites: 'Cajitas favoritas',
};

const TOP_CATEGORIES = 3;
/** Every line makes the widget heavier to send to the home screen, and few of them fit. */
const MAX_LINES = 6;
const pocketsUrl = 'nuvora://pockets';
const pocketUrl = ({ id }: Pocket) => `nuvora://pocket/${encodeURIComponent(id)}`;

function message(topic: WidgetTopic, note: string, url: string): WidgetContent {
  return { title: titles[topic], amount: null, note, lines: [], url };
}

export const signedOut = (topic: WidgetTopic) =>
  message(topic, 'Abre Nuvora y entra con tu cuenta.', 'nuvora://');

export const turnedOff = (topic: WidgetTopic) =>
  message(topic, 'Toca para elegir qué muestra.', 'nuvora://widgets');

type Line = WidgetContent['lines'][number];

/** The first lines, and how many were left out. */
function fit(lines: Line[], url: string): Line[] {
  if (lines.length <= MAX_LINES) return lines;
  const shown = lines.slice(0, MAX_LINES - 1);
  const rest = { name: `${lines.length - shown.length} más`, detail: 'Toca para ver todo' };
  return [...shown, { ...rest, percent: null, url }];
}

const updated = (time: number) => `Al ${formatMoment(time)}`;

/** What is free, and then what each pocket holds. */
export function balanceContent(
  { balance, reserved }: Summary,
  pockets: Pocket[],
  time: number,
): WidgetContent {
  return {
    title: titles.balance,
    amount: formatMoney(balance - reserved),
    note: updated(time),
    lines: fit(
      pockets
        .filter(({ status }) => status !== 'archived')
        .sort((a, b) => b.balance - a.balance)
        .map((pocket) => ({
          name: pocket.name,
          detail: formatMoney(pocket.balance),
          percent: null,
          url: pocketUrl(pocket),
        })),
      pocketsUrl,
    ),
    url: 'nuvora://',
  };
}

export function salaryContent(
  { plan, total, parts }: SalaryMonth,
  month: string,
  time: number,
): WidgetContent {
  if (!plan) return message('salary', 'Toca para repartir tu salario.', 'nuvora://salary/edit');
  if (total === 0) {
    const note = 'Escribe tu salario para saber cuánto aportar.';
    return message('salary', note, 'nuvora://salary/edit');
  }
  const url = 'nuvora://salary';
  return {
    title: `Reparto de ${formatMonth(month).toLowerCase()}`,
    amount: null,
    note: updated(time),
    lines: fit(
      parts.map((part) => {
        const { percent, text } = partProgress(part);
        return {
          name: `${part.name}: ${formatMoney(part.assigned)} al mes`,
          detail: text,
          percent,
          url,
        };
      }),
      url,
    ),
    url,
  };
}

export function expensesContent(
  { expense, expensesByCategory }: Summary,
  month: string,
  time: number,
): WidgetContent {
  const url = 'nuvora://transactions';
  return {
    title: `Gastos de ${formatMonth(month).toLowerCase()}`,
    amount: formatMoney(expense),
    note: updated(time),
    lines: expensesByCategory.slice(0, TOP_CATEGORIES).map(({ name, total }) => ({
      name,
      detail: formatMoney(total),
      percent: null,
      url,
    })),
    url,
  };
}

export function goalsContent(pockets: Pocket[], time: number): WidgetContent {
  const lines = pockets.flatMap((pocket) => {
    const { name, balance, goalAmount, status } = pocket;
    if (goalAmount === null || (status !== 'active' && status !== 'paused')) return [];
    const percent = goalPercent(balance, goalAmount);
    const detail = `${percent} % de ${formatMoney(goalAmount)}`;
    return [{ name, detail, percent, url: pocketUrl(pocket) }];
  });
  if (lines.length === 0) return message('goals', 'Aún no tienes cajitas con meta.', pocketsUrl);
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
): WidgetContent {
  const lines = pockets
    .filter(({ id, status }) => favoriteIds.includes(id) && status !== 'archived')
    .map((pocket) => ({
      name: pocket.name,
      detail: formatMoney(pocket.balance),
      percent: null,
      url: pocketUrl(pocket),
    }));
  if (lines.length === 0) {
    return message('favorites', 'Toca para elegir tus cajitas.', 'nuvora://widgets');
  }
  return {
    title: titles.favorites,
    amount: null,
    note: updated(time),
    lines: fit(lines, pocketsUrl),
    url: pocketsUrl,
  };
}
