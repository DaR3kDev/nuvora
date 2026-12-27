import type { WidgetTopic } from '~/entities/home-widgets';
import { goalPercent, type Pocket } from '~/entities/pocket';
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
  expenses: 'Gastos del mes',
  goals: 'Metas de ahorro',
  favorites: 'Cajitas favoritas',
};

const TOP_CATEGORIES = 3;
const pocketsUrl = 'nuvora://pockets';

function message(topic: WidgetTopic, note: string, url: string): WidgetContent {
  return { title: titles[topic], amount: null, note, lines: [], url };
}

export const signedOut = (topic: WidgetTopic) =>
  message(topic, 'Abre Nuvora y entra con tu cuenta.', 'nuvora://');

export const turnedOff = (topic: WidgetTopic) =>
  message(topic, 'Toca para elegir qué muestra.', 'nuvora://widgets');

const updated = (time: number) => `Al ${formatMoment(time)}`;

export function balanceContent({ balance, reserved }: Summary, time: number): WidgetContent {
  return {
    title: titles.balance,
    amount: formatMoney(balance - reserved),
    note: updated(time),
    lines:
      reserved > 0
        ? [{ name: 'En cajitas', detail: formatMoney(reserved), percent: null, url: pocketsUrl }]
        : [],
    url: 'nuvora://',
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

const pocketUrl = ({ id }: Pocket) => `nuvora://pocket/${encodeURIComponent(id)}`;

export function goalsContent(pockets: Pocket[], time: number): WidgetContent {
  const lines = pockets.flatMap((pocket) => {
    const { name, balance, goalAmount, status } = pocket;
    if (goalAmount === null || (status !== 'active' && status !== 'paused')) return [];
    const percent = goalPercent(balance, goalAmount);
    const detail = `${percent} % de ${formatMoney(goalAmount)}`;
    return [{ name, detail, percent, url: pocketUrl(pocket) }];
  });
  if (lines.length === 0) return message('goals', 'Aún no tienes cajitas con meta.', pocketsUrl);
  return { title: titles.goals, amount: null, note: updated(time), lines, url: pocketsUrl };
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
  return { title: titles.favorites, amount: null, note: updated(time), lines, url: pocketsUrl };
}
