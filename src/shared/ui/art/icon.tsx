import type { Icon as TablerIcon } from '@tabler/icons-react-native';

import { type ThemeColor, useTheme } from '../../theme';

/**
 * A Tabler icon. Import each one from its own path, such as
 * `@tabler/icons-react-native/IconHome`: the package index loads thousands of icons.
 */
export type IconComponent = TablerIcon;

type Props = {
  icon: IconComponent;
  size?: number;
  color?: ThemeColor;
};

export function Icon({ icon: Component, size = 24, color = 'text' }: Props) {
  const theme = useTheme();
  return <Component size={size} color={theme[color]} strokeWidth={1.6} />;
}
