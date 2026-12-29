import { type Budget, budgetProgress } from '~/entities/budget';
import type { Summary } from '~/entities/summary';
import type { formatMoney } from '~/shared/lib';

type Totals = Pick<Summary, 'income' | 'expense' | 'expensesByCategory'>;
type Month = {
  summary: Totals;
  before: Pick<Totals, 'expense'>;
  /** The name of the month before, in lower case. */
  beforeName: string;
  budgets: Pick<Budget, 'limit' | 'spent'>[];
};

/** How a month went, in sentences that anyone understands. `null` when nothing was written down. */
export function monthStory(
  { summary, before, beforeName, budgets }: Month,
  money: typeof formatMoney,
) {
  const { income, expense, expensesByCategory } = summary;
  if (income === 0 && expense === 0) return null;
  const left = income - expense;
  const sentences: string[] = [];
  if (income > 0 && left > 0) {
    const kept = Math.floor((left / income) * 100);
    if (kept > 0) sentences.push(`De cada 100 pesos que entraron, te quedaron ${kept}.`);
  }
  const top = expensesByCategory.at(0);
  if (top && expense > 0) {
    const share = Math.round((top.total / expense) * 10);
    const part = share === 10 ? 'casi todo' : `${share} de cada 10 pesos`;
    const detail = expensesByCategory.length > 1 && share > 0 ? `, ${part}` : '';
    sentences.push(`Lo que más pesó fue ${top.name}: ${money(top.total)}${detail}.`);
  }
  if (before.expense > 0) {
    const change = expense - before.expense;
    sentences.push(
      change === 0
        ? `Gastaste lo mismo que en ${beforeName}.`
        : `Gastaste ${money(Math.abs(change))} ${change > 0 ? 'más' : 'menos'} que en ${beforeName}.`,
    );
  }
  if (budgets.length > 0) {
    const kept = budgets.filter((budget) => !budgetProgress(budget).exceeded).length;
    sentences.push(
      kept === budgets.length
        ? budgets.length === 1
          ? 'Cumpliste tu presupuesto.'
          : `Cumpliste tus ${budgets.length} presupuestos.`
        : `Cumpliste ${kept} de ${budgets.length} presupuestos.`,
    );
  }
  return { left, good: left >= 0, sentences };
}
