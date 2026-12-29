import { Pressable, StyleSheet, View } from 'react-native';

import { formatMonth, useMoney } from '~/shared/lib';
import { Glide, Text } from '~/shared/ui';

type Props = {
  months: { month: string; total: number }[];
  /** Position of the one being compared. */
  chosen: number;
  onChoose: (index: number) => void;
};

/** One bar for each month. Only the chosen one is in color. */
export function MonthBars({ months, chosen, onChoose }: Props) {
  const money = useMoney();
  const highest = Math.max(1, ...months.map(({ total }) => total));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Mes" className="flex-row">
      {months.map(({ month, total }, index) => {
        const selected = index === chosen;
        const share = total / highest;
        return (
          <Pressable
            key={month}
            accessibilityRole="radio"
            accessibilityLabel={`${formatMonth(month)}, ${money(total)}`}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            onPress={() => onChoose(index)}
            className="flex-1 items-center gap-2 rounded-xl py-2 hover:bg-secondary active:bg-secondary"
          >
            <View style={styles.track}>
              <View style={{ flexGrow: 1 - share }} />
              <Glide style={[styles.bar, { flexGrow: share }]}>
                <View
                  className={`flex-1 rounded-t ${selected ? 'bg-primary' : 'bg-muted-foreground opacity-45'}`}
                />
              </Glide>
            </View>
            <Text variant="small" color={selected ? 'text' : 'textSecondary'}>
              {formatMonth(month).slice(0, 3)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 140, width: 24 },
  // A month without anything keeps a line, so it does not look like missing data.
  bar: { flexBasis: 0, minHeight: 2 },
});
