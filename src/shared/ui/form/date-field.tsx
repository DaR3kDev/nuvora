import { useState } from 'react';
import { type Control, type FieldPath, type FieldValues, useController } from 'react-hook-form';
import { View } from 'react-native';

import { formatDayOfMonth, today } from '../../lib/date';
import { Button } from '../actions/button';
import { Appear } from '../motion';
import { Calendar } from './calendar';
import { Choices } from './choices';
import { Field } from './field';

type Connection<T extends FieldValues> = {
  // biome-ignore lint/suspicious/noExplicitAny: the schema's output type does not matter here
  control: Control<T, any, any>;
  name: FieldPath<T>;
};

type Props<T extends FieldValues> = Connection<T> & {
  label?: string;
  /** The day offered next to today: yesterday for what happened, tomorrow for what will. */
  near?: 'yesterday' | 'tomorrow';
};

/** Today or the day next to it with one touch. The rest are in a calendar. */
export function FormDateField<T extends FieldValues>({
  control,
  name,
  label = 'Fecha',
  near = 'yesterday',
}: Props<T>) {
  const { field, fieldState } = useController({ control, name });
  const [open, setOpen] = useState(false);
  const now = today();
  const nearDay = today(near === 'yesterday' ? -1 : 1);
  const isOther = field.value !== now && field.value !== nearDay;

  return (
    <Field label={label} error={fieldState.error?.message}>
      <Choices
        label={label}
        options={[
          { value: now, label: 'Hoy' },
          { value: nearDay, label: near === 'yesterday' ? 'Ayer' : 'Mañana' },
          { value: 'other', label: isOther ? formatDayOfMonth(field.value, now) : 'Otra fecha' },
        ]}
        value={open || isOther ? 'other' : field.value}
        onChange={(next) => {
          if (next === 'other') return setOpen(!open);
          field.onChange(next);
          setOpen(false);
        }}
      />
      {open && (
        <Appear>
          <Calendar
            value={field.value}
            onChange={(day) => {
              field.onChange(day);
              setOpen(false);
            }}
          />
        </Appear>
      )}
    </Field>
  );
}

/** A date that can be left out, saved as an empty text. */
export function FormOptionalDateField<T extends FieldValues>({
  control,
  name,
  label,
}: Connection<T> & { label: string }) {
  const { field, fieldState } = useController({ control, name });
  const [open, setOpen] = useState(false);
  return (
    <Field label={label} error={fieldState.error?.message}>
      <View className="flex-row flex-wrap gap-2">
        <Button
          label={field.value ? formatDayOfMonth(field.value, today()) : 'Elegir fecha'}
          variant="secondary"
          onPress={() => setOpen(!open)}
        />
        {field.value !== '' && (
          <Button
            label="Quitar"
            variant="secondary"
            onPress={() => {
              field.onChange('');
              setOpen(false);
            }}
          />
        )}
      </View>
      {open && (
        <Appear>
          <Calendar
            value={field.value}
            onChange={(day) => {
              field.onChange(day);
              setOpen(false);
            }}
          />
        </Appear>
      )}
    </Field>
  );
}
