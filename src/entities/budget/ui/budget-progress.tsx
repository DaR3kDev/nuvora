import { View } from 'react-native';

import { useMoney } from '~/shared/lib';
import { ProgressBar, Text } from '~/shared/ui';

import { type Budget, budgetProgress, perDay } from '../model/budget';

type Props = {
  budget: Budget;
  /** Of the month, counting today. Omit it for the months that already ended. */
  daysLeft?: number;
};

export function BudgetProgress({ budget, daysLeft = 0 }: Props) {
  const money = useMoney();
  const { name, limit, spent } = budget;
  const { percent, left, exceeded, near, text } = budgetProgress(budget, money);
  const daily = perDay(left, daysLeft);
  const details = [
    `Gastaste ${money(spent)} de ${money(limit)}`,
    near && 'cerca del tope',
    daily > 0 && `${money(daily)} por día`,
  ];
  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap items-center gap-x-3">
        <Text className="grow">{name}</Text>
        <Text variant="amount" color={exceeded ? 'expense' : 'text'}>
          {text}
        </Text>
      </View>
      <ProgressBar percent={percent} label={name} tone={exceeded ? 'over' : 'accent'} />
      <Text variant="small" color="textSecondary">
        {details.filter(Boolean).join(', ')}
      </Text>
    </View>
  );
}
