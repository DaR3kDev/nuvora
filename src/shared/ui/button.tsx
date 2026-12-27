import type { ComponentProps } from 'react';

import { ButtonText, Button as UIButton } from './gluestack/button';

type Variant = 'primary' | 'secondary' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
};

const variants: Record<Variant, ComponentProps<typeof UIButton>['variant']> = {
  primary: 'default',
  secondary: 'secondary',
  danger: 'destructive',
};

export function Button({ label, onPress, variant = 'primary', disabled }: Props) {
  return (
    <UIButton variant={variants[variant]} isDisabled={disabled} onPress={onPress}>
      <ButtonText>{label}</ButtonText>
    </UIButton>
  );
}
