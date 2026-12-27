import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import type { ThemeColor } from '../theme';
import { Icon, type IconComponent } from './icon';
import { usePressScale } from './motion';

type Props = {
  /** Read by screen readers: only the icon is seen. */
  label: string;
  icon: IconComponent;
  size?: number;
  color?: ThemeColor;
  onPress: () => void;
};

export function IconButton({ label, icon, size = 22, color, onPress }: Props) {
  const { style, handlers } = usePressScale();
  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        {...handlers}
        className="size-12 items-center justify-center rounded-full active:bg-secondary"
      >
        <Icon icon={icon} size={size} color={color} />
      </Pressable>
    </Animated.View>
  );
}
