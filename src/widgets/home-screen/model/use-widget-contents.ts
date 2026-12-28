import { useAccounts } from '~/entities/account';
import { useBudgets } from '~/entities/budget';
import { useDebts } from '~/entities/debt';
import { useWidgetSettings, type WidgetTopic } from '~/entities/home-widgets';
import { usePockets } from '~/entities/pocket';
import { useRecurringList } from '~/entities/recurring';
import { useSalaryMonth } from '~/entities/salary-plan';
import { useCurrentMonth } from '~/entities/session';
import { useSummary } from '~/entities/summary';
import { useMoney, useToday } from '~/shared/lib';

import {
  balanceContent,
  expensesContent,
  favoritesContent,
  goalsContent,
  paymentsContent,
  salaryContent,
  turnedOff,
  type WidgetContent,
} from './content';

/** What each widget shows now. `null` while there is no answer from the server. */
export function useWidgetContents(userId: string): Record<WidgetTopic, WidgetContent | null> {
  const { shown, favoritePocketIds } = useWidgetSettings(userId);
  const month = useCurrentMonth();
  const { data: summary, dataUpdatedAt: summaryTime } = useSummary(
    month,
    shown.includes('balance') || shown.includes('expenses'),
  );
  const { data: pockets, dataUpdatedAt: pocketsTime } = usePockets(
    shown.includes('balance') || shown.includes('goals') || shown.includes('favorites'),
  );
  const { data: salary, dataUpdatedAt: salaryTime } = useSalaryMonth(
    shown.includes('salary') ? month : null,
  );
  const spending = useBudgets(shown.includes('expenses') ? month : null);
  // The expenses are worth showing even if the budgets could not be read.
  const budgets = spending.data ?? (spending.isError ? [] : undefined);

  const pays = shown.includes('payments');
  const today = useToday();
  const { data: recurring, dataUpdatedAt: recurringTime } = useRecurringList(pays);
  const { data: debts, dataUpdatedAt: debtsTime } = useDebts(pays);
  const { data: accounts, dataUpdatedAt: accountsTime } = useAccounts();

  const money = useMoney();
  const contentOf = (topic: WidgetTopic, content: WidgetContent | undefined) =>
    shown.includes(topic) ? (content ?? null) : turnedOff(topic);

  return {
    balance: contentOf(
      'balance',
      summary &&
        pockets &&
        balanceContent(summary, pockets, Math.min(summaryTime, pocketsTime), money),
    ),
    payments: contentOf(
      'payments',
      recurring &&
        debts &&
        accounts &&
        paymentsContent(
          { recurring, debts, accounts },
          today,
          Math.min(recurringTime, debtsTime, accountsTime),
          money,
        ),
    ),
    salary: contentOf('salary', salary && salaryContent(salary, month, salaryTime, money)),
    expenses: contentOf(
      'expenses',
      summary && budgets && expensesContent(summary, budgets, month, summaryTime, money),
    ),
    goals: contentOf('goals', pockets && goalsContent(pockets, pocketsTime, money)),
    favorites: contentOf(
      'favorites',
      pockets && favoritesContent(pockets, favoritePocketIds, pocketsTime, money),
    ),
  };
}
