import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';

import { useTheme } from '../../theme';
import { FormError } from '../feedback/status';
import { Input, InputField } from '../gluestack/input';
import { Glide } from '../motion';
import { Text } from '../text/text';

type FieldProps = { label?: string; error?: string; hint?: string; children: ReactNode };

export function Field({ label, error, hint, children }: FieldProps) {
  return (
    <Glide style={styles.field}>
      {label && (
        <Text variant="small" color="textSecondary">
          {label}
        </Text>
      )}
      {children}
      {error ? (
        <FormError message={error} />
      ) : hint ? (
        <Text variant="small" color="textSecondary">
          {hint}
        </Text>
      ) : null}
    </Glide>
  );
}

type TextFieldProps = Omit<ComponentProps<typeof TextInput>, 'style'> & {
  label: string;
  error?: string;
  hint?: string;
  /** For the one value a form is about. */
  large?: boolean;
  /** Read only by screen readers, when the place already says what it is. */
  labelHidden?: boolean;
  /** Inside the box, before the text. */
  leading?: ReactNode;
  /** Inside the box, after the text. */
  trailing?: ReactNode;
};

export function TextField({
  label,
  error,
  hint,
  large,
  labelHidden,
  leading,
  trailing,
  ...props
}: TextFieldProps) {
  const theme = useTheme();
  return (
    <Field label={labelHidden ? undefined : label} error={error} hint={hint}>
      <Input variant={large ? 'underlined' : 'filled'} isInvalid={error !== undefined}>
        {leading && <View className="pl-4">{leading}</View>}
        <InputField
          aria-label={label}
          placeholderTextColor={theme.textSecondary}
          className={
            large
              ? 'min-h-16 px-0 text-[40px] font-medium tabular-nums'
              : leading
                ? 'pl-3'
                : undefined
          }
          {...props}
        />
        {trailing}
      </Input>
    </Field>
  );
}

const styles = StyleSheet.create({ field: { gap: 8 } });
