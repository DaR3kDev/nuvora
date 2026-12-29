import type { Icon as TablerIcon } from '@tabler/icons-react-native';

import { type IconLine, usePreferences } from '../../preferences';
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
  /** To show one that is not chosen. */
  line?: IconLine;
};

const widths: Record<IconLine, number> = { thin: 1.2, normal: 1.6, thick: 2.2 };

export function Icon({ icon: Component, size = 24, color = 'text', line }: Props) {
  const theme = useTheme();
  const chosen = usePreferences((preferences) => preferences.iconLine);
  return <Component size={size} color={theme[color]} strokeWidth={widths[line ?? chosen]} />;
}
