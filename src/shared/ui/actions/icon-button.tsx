import type { ThemeColor } from '../../theme';
import { Icon, type IconComponent } from '../art/icon';
import { Press } from './press';

type Props = {
  /** Read by screen readers: only the icon is seen. */
  label: string;
  icon: IconComponent;
  size?: number;
  color?: ThemeColor;
  onPress: () => void;
};

export function IconButton({ label, icon, size = 22, color, onPress }: Props) {
  return (
    <Press
      accessibilityLabel={label}
      onPress={onPress}
      className="size-12 items-center justify-center rounded-full hover:bg-secondary active:bg-secondary"
    >
      <Icon icon={icon} size={size} color={color} />
    </Press>
  );
}
