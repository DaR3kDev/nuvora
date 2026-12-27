import { type ComponentProps, type ReactNode, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Radius, Spacing, useTheme } from '../../theme';
import { FormError } from '../status';
import { Text } from '../text';

type FieldProps = { label: string; error?: string; hint?: string; children: ReactNode };

export function Field({ label, error, hint, children }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text variant="small" color="textSecondary">
        {label}
      </Text>
      {children}
      {error ? (
        <FormError message={error} />
      ) : hint ? (
        <Text variant="small" color="textSecondary">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

type TextFieldProps = Omit<ComponentProps<typeof TextInput>, 'style'> & {
  label: string;
  error?: string;
  hint?: string;
  large?: boolean;
};

export function TextField({
  label,
  error,
  hint,
  large,
  onFocus,
  onBlur,
  ...props
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Field label={label} error={error} hint={hint}>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textSecondary}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          large && styles.large,
          {
            color: theme.text,
            backgroundColor: theme.surface,
            borderColor: error ? theme.expense : focused ? theme.accent : theme.surface,
            outlineColor: theme.accent,
          },
        ]}
        {...props}
      />
    </Field>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  input: {
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.control,
    borderWidth: 2,
    fontSize: 16,
  },
  large: { minHeight: 72, fontSize: 32, fontWeight: 600, fontVariant: ['tabular-nums'] },
});
