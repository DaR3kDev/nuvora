import { View } from 'react-native';

import { useMoney } from '~/shared/lib';
import { Text, useCounted } from '~/shared/ui';

type Props = { income: number; expense: number };

/** What came in and went out in the month, and the difference. */
export function MonthTotals({ income, expense }: Props) {
  const money = useMoney();
  const left = income - expense;
  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-x-6 gap-y-3">
        <Total label="Entró" amount={income} />
        <Total label="Salió" amount={expense} />
      </View>
      {(income > 0 || expense > 0) && (
        <Text variant="small" color="textSecondary">
          {left >= 0
            ? `Entraron ${money(left)} más de lo que salió`
            : `Salieron ${money(-left)} más de lo que entró`}
        </Text>
      )}
    </View>
  );
}

function Total({ label, amount }: { label: string; amount: number }) {
  const money = useMoney();
  const shown = useCounted(amount);
  return (
    <View className="min-w-32 flex-1">
      <Text variant="small" color="textSecondary">
        {label}
      </Text>
      <Text className="text-xl leading-7 font-medium tabular-nums">{money(shown)}</Text>
    </View>
  );
}
