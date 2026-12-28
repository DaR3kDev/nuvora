import { useWidgetSettings, type WidgetTopic } from '~/entities/home-widgets';
import { usePockets } from '~/entities/pocket';
import { useSalaryMonth } from '~/entities/salary-plan';
import { useCurrentMonth } from '~/entities/session';
import { useSummary } from '~/entities/summary';

import {
  balanceContent,
  expensesContent,
  favoritesContent,
  goalsContent,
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
  const contentOf = (topic: WidgetTopic, content: WidgetContent | undefined) =>
    shown.includes(topic) ? (content ?? null) : turnedOff(topic);

  return {
    balance: contentOf(
      'balance',
      summary && pockets && balanceContent(summary, pockets, Math.min(summaryTime, pocketsTime)),
    ),
    salary: contentOf('salary', salary && salaryContent(salary, month, salaryTime)),
    expenses: contentOf('expenses', summary && expensesContent(summary, month, summaryTime)),
    goals: contentOf('goals', pockets && goalsContent(pockets, pocketsTime)),
    favorites: contentOf(
      'favorites',
      pockets && favoritesContent(pockets, favoritePocketIds, pocketsTime),
    ),
  };
}
