import type { Category } from '~/entities/category';
import { useSalaryMonth } from '~/entities/salary-plan';
import { useMonthStart } from '~/entities/session';
import type { Transaction } from '~/entities/transaction';
import { formatMoney, isDay, monthAt } from '~/shared/lib';
import { Appear, Text } from '~/shared/ui';

type Props = {
  /** The expense as it was saved, when editing one. */
  saved?: Transaction;
  categories: Category[];
  categoryId: string;
  amount: number;
  date: string;
};

/** What this expense leaves in its part of the salary, before saving it. */
export function PartHint({ saved, categories, categoryId, amount, date }: Props) {
  const start = useMonthStart();
  const month = isDay(date) ? monthAt(date, start) : null;
  const { data } = useSalaryMonth(month);
  const partOf = (id: string) => categories.find((category) => category.id === id)?.salaryPartId;
  const part = data?.parts.find(({ id }) => id === partOf(categoryId));
  if (!data || data.total === 0 || !part) return null;

  const { name, assigned, used } = part;
  // The saved amount is already counted in `used`. It is being replaced, not added.
  const counted =
    saved?.type === 'expense' &&
    monthAt(saved.date, start) === month &&
    partOf(saved.categoryId) === part.id
      ? saved.amount
      : 0;
  const left = assigned - (used - counted) - amount;

  if (part.kind === 'save') {
    return (
      <Appear>
        <Text variant="small" color="textSecondary">
          {left > 0
            ? `${name}: te faltarían ${formatMoney(left)} este mes para tu meta.`
            : `${name}: con esto cumples la meta del mes.`}
        </Text>
      </Appear>
    );
  }
  return (
    <Appear>
      <Text variant="small" color={left < 0 ? 'expense' : 'textSecondary'}>
        {left < 0
          ? `${name}: te pasarías por ${formatMoney(-left)} de los ${formatMoney(assigned)} del mes.`
          : `${name}: te quedarían ${formatMoney(left)} de ${formatMoney(assigned)} del mes.`}
      </Text>
    </Appear>
  );
}
