import { createInput } from '@gluestack-ui/core/input/creator';
import { tva, type VariantProps, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import type { ComponentProps } from 'react';
import { Pressable, TextInput, View } from 'react-native';

const UIInput = createInput({
  Root: withStyleContext(View, 'INPUT'),
  Icon: View,
  Slot: Pressable,
  Input: TextInput,
});

const inputStyle = tva({
  base: 'min-h-12 w-full flex-row items-center border data-[focus=true]:border-foreground data-[invalid=true]:border-destructive',
  variants: {
    variant: {
      filled: 'rounded-xl border-secondary bg-secondary',
      /** Only a line below, for the one value a form is about. */
      underlined: 'border-x-0 border-t-0 border-border',
    },
  },
});

const inputFieldStyle = tva({
  base: 'min-h-12 min-w-0 flex-1 px-4 text-base text-foreground web:outline-none',
});

type InputProps = ComponentProps<typeof UIInput> &
  VariantProps<typeof inputStyle> & { className?: string };

export function Input({ className, variant = 'filled', ...props }: InputProps) {
  return <UIInput {...props} className={inputStyle({ variant, class: className })} context={{}} />;
}

type UIFieldProps = ComponentProps<typeof UIInput.Input>;

export function InputField({ className, ...props }: ComponentProps<typeof TextInput>) {
  return (
    <UIInput.Input
      // gluestack-ui types this ref as the props. It is the `TextInput` itself.
      {...(props as UIFieldProps)}
      className={inputFieldStyle({ class: className })}
    />
  );
}
