import { useState } from 'react';
import { type Control, useController } from 'react-hook-form';
import { StyleSheet } from 'react-native';

import type { transactionSchema } from '~/entities/transaction';
import { today } from '~/shared/lib';
import { Choices, Field, Glide, TextField } from '~/shared/ui';

type Values = (typeof transactionSchema)['_input'];
type Choice = 'today' | 'yesterday' | 'other';

const options = [
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: 'other', label: 'Otra fecha' },
] as const;

function toChoice(date: string): Choice {
  if (date === today()) return 'today';
  return date === today(-1) ? 'yesterday' : 'other';
}

/** Today or yesterday with one touch. The date is only written for the rest. */
export function DateField({ control }: { control: Control<Values> }) {
  const { field, fieldState } = useController({ control, name: 'date' });
  const [choice, setChoice] = useState(() => toChoice(field.value));

  return (
    <Glide style={styles.date}>
      <Field label="Fecha">
        <Choices
          label="Fecha"
          options={options}
          value={choice}
          onChange={(next) => {
            setChoice(next);
            if (next !== 'other') field.onChange(today(next === 'today' ? 0 : -1));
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
