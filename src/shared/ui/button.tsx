import { Pressable, StyleSheet } from 'react-native';

import { Radius, Spacing, type ThemeColor, useTheme } from '../theme';

import { Text } from './text';

type Variant = 'primary' | 'secondary' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
};

const palette: Record<Variant, { fill: ThemeColor; label: ThemeColor }> = {
  primary: { fill: 'accent', label: 'onAccent' },
  secondary: { fill: 'raised', label: 'text' },
  danger: { fill: 'surface', label: 'expense' },
};

export function Button({ label, onPress, variant = 'primary', disabled }: Props) {
  const theme = useTheme();
  const color = palette[variant];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme[color.fill] },
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text variant="strong" color={color.label} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: Spacing.two,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { textAlign: 'center' },
  dimmed: { opacity: 0.6 },
});
