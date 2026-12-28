import type { ComponentProps, ReactNode } from 'react';
import { type Control, type FieldPath, type FieldValues, useController } from 'react-hook-form';

import { Choices } from './choices';
import { Field, TextField } from './field';
import { MoneyField } from './money-field';

// The same fields, connected to a React Hook Form `control`. Each shows its own error.

type Connection<T extends FieldValues> = {
  // biome-ignore lint/suspicious/noExplicitAny: the schema's output type does not matter here
  control: Control<T, any, any>;
  name: FieldPath<T>;
};

type FormTextFieldProps<T extends FieldValues> = Connection<T> &
  Omit<ComponentProps<typeof TextField>, 'value' | 'onChangeText' | 'error'>;

export function FormTextField<T extends FieldValues>({
  control,
  name,
  ...props
}: FormTextFieldProps<T>) {
  const { field, fieldState } = useController({ control, name });
  return (
    <TextField
      ref={field.ref}
      value={field.value}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
      {...props}
    />
  );
}

type FormMoneyFieldProps<T extends FieldValues> = Connection<T> &
  Omit<ComponentProps<typeof MoneyField>, 'value' | 'onChange' | 'error'>;

export function FormMoneyField<T extends FieldValues>({
  control,
  name,
  ...props
}: FormMoneyFieldProps<T>) {
  const { field, fieldState } = useController({ control, name });
  return (
    <MoneyField
      value={field.value}
      onChange={field.onChange}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
      {...props}
    />
  );
}

type FormChoicesProps<T extends FieldValues> = Connection<T> & {
  label: string;
  hint?: string;
  options: readonly { value: string; label: string; icon?: ReactNode }[];
  iconsOnly?: boolean;
  grid?: boolean;
  /** Joined on one line and without a visible label: the options explain themselves. */
  segmented?: boolean;
  /** Runs after the new value is set. */
  onChanged?: () => void;
};

export function FormChoices<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  onChanged,
  ...props
}: FormChoicesProps<T>) {
  const { field, fieldState } = useController({ control, name });
  return (
    <Field
      label={props.segmented ? undefined : label}
      hint={hint}
      error={fieldState.error?.message}
    >
      <Choices
        label={label}
        value={field.value}
        onChange={(value) => {
          if (value === field.value) return;
          field.onChange(value);
          onChanged?.();
        }}
        {...props}
      />
    </Field>
  );
}
