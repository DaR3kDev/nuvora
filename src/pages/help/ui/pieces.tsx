import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import { Pressable, View } from 'react-native';

import { Icon, type IconComponent, RowIcon, Text } from '~/shared/ui';

export function Step({ number, text }: { number: number; text: string }) {
  return (
    <View className="flex-row gap-3">
      <View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        className="size-7 items-center justify-center rounded-full bg-secondary"
      >
        <Text variant="small">{number}</Text>
      </View>
      <Text className="flex-1">{text}</Text>
    </View>
  );
}

type PartProps = {
  icon: IconComponent;
  title: string;
  detail: string;
  /** Something a person would write there. */
  example: string;
  onPress: () => void;
};

/** Like a row of a list, with room for the whole explanation. */
export function Part({ icon, title, detail, example, onPress }: PartProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3 hover:bg-secondary active:bg-secondary"
    >
      <RowIcon>
        <Icon icon={icon} size={22} color="textSecondary" />
      </RowIcon>
      <View className="flex-1">
        <Text variant="strong">{title}</Text>
        <Text>{detail}</Text>
        <Text color="textSecondary">Ejemplo: {example}</Text>
      </View>
      <Icon icon={IconChevronRight} size={18} color="textSecondary" />
    </Pressable>
  );
}

export function Tip({ icon, text }: { icon: IconComponent; text: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <Icon icon={icon} size={22} color="textSecondary" />
      <Text className="flex-1">{text}</Text>
    </View>
  );
}
