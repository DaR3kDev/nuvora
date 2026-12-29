import { View } from 'react-native';

import type { CategoryTotal } from '~/entities/summary';
import { useMoney } from '~/shared/lib';
import { ProgressBar, Text } from '~/shared/ui';

type Props = { categories: CategoryTotal[]; total: number };

/** From the biggest expense to the smallest. Only the first one is in color. */
export function CategoryBreakdown({ categories, total }: Props) {
  const money = useMoney();
  return (
    <View className="gap-5">
      {categories.map(({ id, name, total: spent }, index) => {
        const share = (spent / total) * 100;
        return (
          <View key={id} className="gap-2">
            <View className="flex-row items-center gap-3">
              <Text numberOfLines={1} className="shrink">
                {name}
              </Text>
              <Text variant="small" color="textSecondary" className="flex-1 tabular-nums">
                {share < 1 ? '<1' : Math.round(share)} %
              </Text>
              <Text variant="amount">{money(spent)}</Text>
            </View>
            <ProgressBar percent={share} label={name} tone={index === 0 ? 'accent' : 'neutral'} />
          </View>
        );
      })}
    </View>
  );
}
