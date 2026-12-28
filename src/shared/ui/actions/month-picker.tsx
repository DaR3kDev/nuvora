import IconChevronLeft from '@tabler/icons-react-native/IconChevronLeft';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import { StyleSheet, View } from 'react-native';

import { formatMonth, formatRange, shiftMonth } from '../../lib/date';
import { SlideOnChange } from '../motion';
import { Text } from '../text/text';
import { IconButton } from './icon-button';

type Props = { month: string; onChange: (month: string) => void };

export function MonthPicker({ month, onChange }: Props) {
  const range = formatRange(month);
  return (
    <View className={`-mr-3 flex-row items-center ${range ? 'pb-2' : ''}`}>
      <SlideOnChange value={month} style={styles.month}>
        <Text variant="heading" accessibilityLiveRegion="polite">
          {formatMonth(month)}
        </Text>
        {range && (
          <Text variant="small" color="textSecondary">
            {range}
          </Text>
        )}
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
