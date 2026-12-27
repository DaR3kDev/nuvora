import { useState } from 'react';
import { type Control, type FieldPath, type FieldValues, useController } from 'react-hook-form';
import { StyleSheet } from 'react-native';

import { today } from '../../lib/date';
import { Glide } from '../motion';
import { Choices } from './choices';
import { Field, TextField } from './field';

type Props<T extends FieldValues> = {
  // biome-ignore lint/suspicious/noExplicitAny: the schema's output type does not matter here
  control: Control<T, any, any>;
  name: FieldPath<T>;
  label?: string;
  /** The day offered next to today: yesterday for what happened, tomorrow for what will. */
  near?: 'yesterday' | 'tomorrow';
};

type Choice = 'today' | 'near' | 'other';

/** Today or the day next to it with one touch. The date is only written for the rest. */
export function FormDateField<T extends FieldValues>({
  control,
  name,
  label = 'Fecha',
  near = 'yesterday',
}: Props<T>) {
  const { field, fieldState } = useController({ control, name });
  const offset = near === 'yesterday' ? -1 : 1;
  const [choice, setChoice] = useState<Choice>(() => {
    if (field.value === today()) return 'today';
    return field.value === today(offset) ? 'near' : 'other';
  });

  return (
    <Glide style={styles.date}>
      <Field label={label}>
        <Choices
          label={label}
          options={[
            { value: 'today', label: 'Hoy' },
            { value: 'near', label: near === 'yesterday' ? 'Ayer' : 'Mañana' },
            { value: 'other', label: 'Otra fecha' },
          ]}
          value={choice}
          onChange={(next) => {
            setChoice(next);
            if (next !== 'other') field.onChange(today(next === 'today' ? 0 : offset));
          }}
        />
      </Field>
      {choice === 'other' && (
        <TextField
          label="Escribe la fecha"
          placeholder="AAAA-MM-DD"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          value={field.value}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    </Glide>
  );
}

const styles = StyleSheet.create({ date: { gap: 12 } });
