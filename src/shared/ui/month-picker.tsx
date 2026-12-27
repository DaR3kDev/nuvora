import IconChevronLeft from '@tabler/icons-react-native/IconChevronLeft';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import { StyleSheet, View } from 'react-native';

import { formatMonth, shiftMonth } from '../lib/date';
import { IconButton } from './icon-button';
import { SlideOnChange } from './motion';
import { Text } from './text';

type Props = { month: string; onChange: (month: string) => void };

export function MonthPicker({ month, onChange }: Props) {
  return (
    <View className="-mr-3 flex-row items-center">
      <SlideOnChange value={month} style={styles.month}>
        <Text variant="heading" accessibilityLiveRegion="polite">
          {formatMonth(month)}
        </Text>
      </SlideOnChange>
      <IconButton
        label="Mes anterior"
        icon={IconChevronLeft}
        size={20}
        color="textSecondary"
        onPress={() => onChange(shiftMonth(month, -1))}
      />
      <IconButton
        label="Mes siguiente"
        icon={IconChevronRight}
        size={20}
        color="textSecondary"
        onPress={() => onChange(shiftMonth(month, 1))}
      />
    </View>
  );
}

const styles = StyleSheet.create({ month: { flex: 1 } });
