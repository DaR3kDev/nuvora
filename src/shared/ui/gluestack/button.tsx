import { createButton } from '@gluestack-ui/core/button/creator';
import {
  tva,
  useStyleContext,
  type VariantProps,
  withStyleContext,
} from '@gluestack-ui/utils/nativewind-utils';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

const SCOPE = 'BUTTON';

const UIButton = createButton({
  Root: withStyleContext(Pressable, SCOPE),
  Text,
  Group: View,
  Spinner: ActivityIndicator,
  Icon: View,
});

const buttonStyle = tva({
  base: 'min-h-12 flex-row items-center justify-center gap-2 rounded-xl px-5 py-2 hover:opacity-90 active:opacity-80 data-[disabled=true]:opacity-50',
  variants: {
    variant: {
      default: 'bg-foreground',
      secondary: 'bg-secondary',
      destructive: 'bg-destructive-soft',
      quiet: 'hover:bg-secondary active:bg-secondary',
    },
  },
});

const buttonTextStyle = tva({
  base: 'text-center text-base font-medium',
  parentVariants: {
    variant: {
      default: 'text-background',
      secondary: 'text-foreground',
      destructive: 'text-destructive',
      quiet: 'text-destructive',
    },
  },
});

type ButtonProps = Omit<ComponentProps<typeof UIButton>, 'context'> &
  VariantProps<typeof buttonStyle> & { className?: string };

export function Button({ className, variant = 'default', ...props }: ButtonProps) {
  return (
    <UIButton
      {...props}
      className={buttonStyle({ variant, class: className })}
      context={{ variant }}
    />
  );
}

type ButtonTextProps = ComponentProps<typeof UIButton.Text> & { className?: string };

export function ButtonText({ className, ...props }: ButtonTextProps) {
  const { variant } = useStyleContext(SCOPE);
  return (
    <UIButton.Text
      {...props}
      className={buttonTextStyle({ parentVariants: { variant }, class: className })}
    />
  );
}
