import { type Budget, budgetProgress } from '~/entities/budget';
import type { BudgetWarnings } from '~/entities/reminders';
import type { ScheduledNotice } from '~/shared/notifications';

const HOUR = 9;

/** The next morning: at the moment of spending, the form already says it. */
function nextMorning(now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), HOUR);
  return today > now ? today : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, HOUR);
}

/**
 * The budgets that are nearly spent, or over. Each one is told once when it gets close and once
 * when it goes over: `warnings` keeps when, and only for this month.
 */
export function budgetReminders(
  budgets: Budget[],
  month: string,
  warnings: BudgetWarnings,
  now: Date,
) {
  const next: BudgetWarnings = Object.fromEntries(
    Object.entries(warnings).filter(([key]) => key.startsWith(`${month}:`)),
  );
  const reminders = budgets.flatMap((budget): ScheduledNotice[] => {
    const { near, exceeded } = budgetProgress(budget);
    if (!near && !exceeded) return [];
    // The storage of the phone is small: a part of the id is enough to tell them apart.
    const key = `${month}:${budget.id.slice(0, 8)}:${exceeded ? 'over' : 'near'}`;
    next[key] ??= nextMorning(now).getTime();
    const date = new Date(next[key]);
    if (date <= now) return [];
    return [
      {
        title: exceeded ? `${budget.name} pasó su tope` : `${budget.name} va llegando a su tope`,
        body: exceeded
          ? 'Mira en qué se fue y ajusta el resto del mes.'
          : 'Todavía estás a tiempo. Mira cuánto te queda por día.',
        face: 'waiting',
        path: 'budgets',
        date,
      },
    ];
  });
  return { reminders, warnings: next };
}
