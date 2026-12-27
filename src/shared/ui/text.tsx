import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

const variants = {
  display: 'text-[44px] leading-[52px] font-medium tabular-nums',
  title: 'text-[26px] leading-8 font-medium',
  heading: 'text-lg leading-6 font-medium',
  body: 'text-base leading-6',
  strong: 'text-base leading-6 font-medium',
  small: 'text-sm leading-5',
  amount: 'text-base leading-6 font-medium tabular-nums',
};

const colors = {
  text: 'text-foreground',
  textSecondary: 'text-muted-foreground',
  income: 'text-income',
  expense: 'text-destructive',
};

export type TextProps = NativeTextProps & {
  variant?: keyof typeof variants;
  color?: keyof typeof colors;
};

export function Text({ variant = 'body', color = 'text', className = '', ...props }: TextProps) {
  return <NativeText {...props} className={`${variants[variant]} ${colors[color]} ${className}`} />;
}
