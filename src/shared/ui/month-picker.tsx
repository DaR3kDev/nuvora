import IconChevronLeft from '@tabler/icons-react-native/IconChevronLeft';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import { Pressable, View } from 'react-native';

import { formatMonth, shiftMonth } from '../lib/date';
import { Icon, type IconComponent } from './icon';
import { Text } from './text';

type Props = { month: string; onChange: (month: string) => void };

export function MonthPicker({ month, onChange }: Props) {
  return (
    <View className="-mr-3 flex-row items-center">
      <Text variant="heading" accessibilityLiveRegion="polite" className="flex-1">
        {formatMonth(month)}
      </Text>
      <Arrow
        label="Mes anterior"
        icon={IconChevronLeft}
        onPress={() => onChange(shiftMonth(month, -1))}
      />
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
      className="size-12 items-center justify-center rounded-full active:bg-secondary"
    >
      <Icon icon={icon} size={20} color="textSecondary" />
    </Pressable>
  );
}
