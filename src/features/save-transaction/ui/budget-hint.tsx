import { budgetProgress, useBudgets } from '~/entities/budget';
import { useMonthStart } from '~/entities/session';
import type { Transaction } from '~/entities/transaction';
import { isDay, monthAt, useMoney } from '~/shared/lib';
import { Appear, Text } from '~/shared/ui';

type Props = {
  /** The expense as it was saved, when editing one. */
  saved?: Transaction;
  categoryId: string;
  amount: number;
  date: string;
};

/** What this expense leaves in the budget of its category, before saving it. */
export function BudgetHint({ saved, categoryId, amount, date }: Props) {
  const money = useMoney();
  const start = useMonthStart();
  const month = isDay(date) ? monthAt(date, start) : null;
  const budget = useBudgets(month).data?.find(({ id }) => id === categoryId);
  if (!budget) return null;
  // The saved amount is already counted. It is being replaced, not added.
  const counted =
    saved?.type === 'expense' &&
    saved.categoryId === categoryId &&
    monthAt(saved.date, start) === month
      ? saved.amount
      : 0;
  const { left, exceeded, near } = budgetProgress({
    limit: budget.limit,
    spent: budget.spent - counted + amount,
  });
  const text = exceeded
    ? `te pasarías por ${money(-left)}`
    : `te quedarían ${money(left)}${near ? ', ya cerca del tope' : ''}`;
  return (
    <Appear>
      <Text variant="small" color={exceeded ? 'expense' : 'textSecondary'}>
        Presupuesto de {budget.name}: {text}
      </Text>
    </Appear>
  );
}
