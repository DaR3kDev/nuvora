import IconArrowsExchange from '@tabler/icons-react-native/IconArrowsExchange';
import IconMinus from '@tabler/icons-react-native/IconMinus';
import IconPlus from '@tabler/icons-react-native/IconPlus';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { PocketMovementType } from '~/entities/pocket';
import { Icon, type IconComponent, Text, usePressScale } from '~/shared/ui';

type Props = { receives: boolean; hasMoney: boolean; onMove: (type: PocketMovementType) => void };

/** What can be done with the money of a pocket, side by side and within reach of the thumb. */
export function PocketActions({ receives, hasMoney, onMove }: Props) {
  if (!receives && !hasMoney) return null;
  return (
    <View className="flex-row gap-2">
      {receives && (
        <Action main icon={IconPlus} label="Aportar" onPress={() => onMove('deposit')} />
      )}
      {hasMoney && (
        <>
          <Action icon={IconMinus} label="Retirar" onPress={() => onMove('withdrawal')} />
          <Action icon={IconArrowsExchange} label="Trasladar" onPress={() => onMove('transfer')} />
        </>
      )}
    </View>
  );
}

type ActionProps = { icon: IconComponent; label: string; main?: boolean; onPress: () => void };

function Action({ icon, label, main, onPress }: ActionProps) {
  const { style, handlers } = usePressScale();
  return (
    <Animated.View style={[{ flex: 1 }, style]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        {...handlers}
        className={`min-h-16 items-center justify-center gap-1 rounded-2xl py-3 active:opacity-80 ${main ? 'bg-foreground' : 'bg-popover'}`}
      >
        <Icon icon={icon} size={22} color={main ? 'background' : 'text'} />
        <Text variant="small" color={main ? 'onInk' : 'text'}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
