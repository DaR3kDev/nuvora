import type { ComponentProps } from 'react';
import Animated from 'react-native-reanimated';

import { ButtonText, Button as UIButton } from '../gluestack/button';
import { usePressScale } from '../motion';

/** `quiet` is a `danger` that nobody came for: only its text is red. */
type Variant = 'primary' | 'secondary' | 'danger' | 'quiet';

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
  quiet: 'quiet',
};

export function Button({ label, onPress, variant = 'primary', disabled }: Props) {
  const { style, handlers } = usePressScale();
  return (
    <Animated.View style={style}>
      <UIButton variant={variants[variant]} isDisabled={disabled} onPress={onPress} {...handlers}>
        <ButtonText>{label}</ButtonText>
      </UIButton>
    </Animated.View>
  );
}
