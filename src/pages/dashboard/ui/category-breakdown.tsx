import { StyleSheet, View } from 'react-native';

import { CategorySymbol } from '~/entities/category';
import type { CategoryTotal } from '~/entities/summary';
import { formatMoney } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import { ProgressBar, Text } from '~/shared/ui';

type Props = { categories: CategoryTotal[]; total: number };

export function CategoryBreakdown({ categories, total }: Props) {
  return (
    <View style={styles.list}>
      {categories.map((category) => {
        const share = (category.total / total) * 100;
        return (
          <View key={category.id} style={styles.row}>
            <CategorySymbol icon={category.icon} color="textSecondary" />
            <View style={styles.detail}>
              <View style={styles.line}>
                <Text numberOfLines={1} style={styles.name}>
                  {category.name}
                </Text>
                <Text variant="amount">{formatMoney(category.total)}</Text>
              </View>
              <View style={styles.line}>
                <View style={styles.name}>
                  <ProgressBar percent={share} label={category.name} />
                </View>
                <Text variant="small" color="textSecondary" style={styles.share}>
                  {share < 1 ? '<1' : Math.round(share)} %
                </Text>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  detail: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1 },
  share: { minWidth: 44, textAlign: 'right' },
});
