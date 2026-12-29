import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import * as z from 'zod';

import { saveMonthStart } from '~/entities/session';
import { formatMonth, formatRange, monthAt, monthStartSchema, useToday } from '~/shared/lib';
import { Appear, Card, Field, FormActions, Pop, Text } from '~/shared/ui';

const formSchema = z.object({ monthStart: monthStartSchema });

const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

type Props = { monthStart: number; onDone: () => void };

export function MonthStartForm({ monthStart, onDone }: Props) {
  const form = useForm({ resolver: zodResolver(formSchema), defaultValues: { monthStart } });
  const { field } = useController({ control: form.control, name: 'monthStart' });
  const month = monthAt(useToday(), field.value);
  return (
    <>
      <Text color="textSecondary">
        Si te pagan el 25, por ejemplo, tu mes puede ir del 25 al 24. Así ves lo que gastas de cada
        pago en un solo lugar.
      </Text>
      <Field label="Día en que empieza">
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Día en que empieza"
          className="flex-row flex-wrap rounded-2xl bg-card p-2"
        >
          {DAYS.map((day) => (
            <Day
              key={day}
              day={day}
              chosen={day === field.value}
              onPress={() => field.onChange(day)}
            />
          ))}
        </View>
      </Field>
      <Appear key={month}>
        <Card>
          <Text variant="small" color="textSecondary">
            Este mes sería
          </Text>
          <Text variant="heading" accessibilityLiveRegion="polite">
            {formatMonth(month)}
          </Text>
          <Text color="textSecondary">{formatRange(month) ?? 'Como en el calendario'}</Text>
        </Card>
      </Appear>
      <Text variant="small" color="textSecondary">
        {field.value > 28 && 'En los meses más cortos empieza el último día. '}
        Si a veces te pagan antes, elige el día más temprano. Cambian Inicio, Movimientos,
        presupuestos, reparto y comparaciones, también en los meses que ya pasaron. Tus movimientos
        no se tocan.
      </Text>
      <FormActions
        form={form}
        onSave={saveMonthStart}
        savedMessage="Tu mes quedó actualizado"
        onDone={onDone}
      />
    </>
  );
}

type DayProps = { day: number; chosen: boolean; onPress: () => void };

function Day({ day, chosen, onPress }: DayProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`Día ${day}`}
      accessibilityState={{ checked: chosen }}
      aria-checked={chosen}
      onPress={onPress}
      className="h-11 items-center justify-center"
      style={{ width: `${100 / 7}%` }}
    >
      <Pop
        active={chosen}
        className={`size-10 items-center justify-center rounded-full ${chosen ? 'bg-foreground' : 'hover:bg-secondary active:bg-secondary'}`}
      >
        <Text color={chosen ? 'onInk' : 'text'} className="tabular-nums">
          {day}
        </Text>
      </Pop>
    </Pressable>
  );
}
