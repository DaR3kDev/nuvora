import IconChevronLeft from '@tabler/icons-react-native/IconChevronLeft';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatMonth, shiftMonth } from '../lib/date';
import { Spacing } from '../theme';
import { Icon, type IconComponent } from './icon';
import { Text } from './text';

type Props = { month: string; onChange: (month: string) => void };

export function MonthPicker({ month, onChange }: Props) {
  return (
    <View style={styles.row}>
      <Arrow
        label="Mes anterior"
        icon={IconChevronLeft}
        onPress={() => onChange(shiftMonth(month, -1))}
      />
      <Text variant="strong" accessibilityLiveRegion="polite">
        {formatMonth(month)}
      </Text>
      <Arrow
        label="Mes siguiente"
        icon={IconChevronRight}
        onPress={() => onChange(shiftMonth(month, 1))}
      />
    </View>
  );
}

type ArrowProps = { label: string; icon: IconComponent; onPress: () => void };

function Arrow({ label, icon, onPress }: ArrowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
    >
      <Icon icon={icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  arrow: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.5 },
});
