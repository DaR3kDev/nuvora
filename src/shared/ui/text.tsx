import { Text as NativeText, type TextProps as NativeTextProps, StyleSheet } from 'react-native';

import { type ThemeColor, useTheme } from '../theme';

export type TextProps = NativeTextProps & {
  variant?: keyof typeof styles;
  color?: ThemeColor;
};

export function Text({ variant = 'body', color = 'text', style, ...props }: TextProps) {
  const theme = useTheme();
  return <NativeText style={[styles[variant], { color: theme[color] }, style]} {...props} />;
}

const styles = StyleSheet.create({
  display: { fontSize: 40, lineHeight: 48, fontWeight: 600, fontVariant: ['tabular-nums'] },
  title: { fontSize: 28, lineHeight: 36, fontWeight: 600 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: 600 },
  body: { fontSize: 16, lineHeight: 24 },
  strong: { fontSize: 16, lineHeight: 24, fontWeight: 500 },
  small: { fontSize: 14, lineHeight: 20 },
  amount: { fontSize: 16, lineHeight: 24, fontWeight: 500, fontVariant: ['tabular-nums'] },
});
