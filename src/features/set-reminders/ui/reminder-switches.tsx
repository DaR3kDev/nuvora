import { useState } from 'react';
import { Linking, View } from 'react-native';

import { canUpdate, watchUpdates } from '~/entities/app-update';
import {
  type DailyHour,
  type DailyTimes,
  dailyHours,
  dailyTimes,
  setReminders,
  useReminderSettings,
} from '~/entities/reminders';
import { askToNotify, showNow } from '~/shared/notifications';
import { setPreferences, usePreferences } from '~/shared/preferences';
import { Appear, Button, Card, Choices, FormError, SwitchRow, Text, toast } from '~/shared/ui';

import { usualReminders } from '../model/usual';

const hourOptions = dailyHours.map((hour) => ({
  value: String(hour),
  label: hour === 12 ? '12 m.' : hour < 12 ? `${hour} a. m.` : `${hour - 12} p. m.`,
}));
const timesLabels: Record<DailyTimes, string> = { 1: 'Una', 2: 'Dos', 3: 'Tres' };
const timesOptions = dailyTimes.map((times) => ({
  value: String(times),
  label: timesLabels[times],
}));

/** Those that are only on or off. */
const monthly = [
  {
    key: 'payments',
    label: 'Pagos próximos',
    detail: 'Repeticiones, deudas y tarjetas. El día antes, a las 9 a. m.',
  },
  {
    key: 'budgets',
    label: 'Presupuestos',
    detail: 'Cuando una categoría va por el 80 % de su tope o lo pasa.',
  },
  {
    key: 'monthEnd',
    label: 'Resumen del mes',
    detail: 'Cómo te fue, al día siguiente de cerrarlo.',
  },
] as const;

export function ReminderSwitches({ userId }: { userId: string }) {
  const settings = useReminderSettings(userId);
  const { daily, times } = settings;
  const announceUpdates = usePreferences((preferences) => preferences.announceUpdates);
  const [denied, setDenied] = useState(false);
  const change = (changes: Parameters<typeof setReminders>[1]) => setReminders(userId, changes);

  /** Nothing can be turned on without permission, and anything can be turned off. */
  async function flip(on: boolean, apply: () => void) {
    if (on) {
      const allowed = await askToNotify().catch(() => false);
      setDenied(!allowed);
      if (!allowed) return;
    }
    apply();
  }

  const test = () =>
    flip(true, () => {
      showNow({
        title: 'Así te llegarán los avisos',
        body: 'Si ves este mensaje, todo está listo.',
        face: 'party',
        path: 'reminders',
      }).catch(() => toast.error('No se pudo mostrar el aviso. Inténtalo de nuevo.'));
    });

  return (
    <View className="gap-3">
      <View className="gap-3">
        <Card>
          <SwitchRow
            label="Anotar los gastos del día"
            detail="Si ya anotaste algo, ese día no insiste."
            value={daily !== null}
            onChange={(on) =>
              flip(on, () =>
                change(
                  on
                    ? { daily: usualReminders.daily, times: usualReminders.times }
                    : { daily: null },
                ),
              )
            }
          />
        </Card>
        {daily !== null && (
          <Appear>
            <View className="gap-3">
              <Choices
                label="Hora del aviso"
                options={hourOptions}
                value={String(daily)}
                onChange={(hour) => change({ daily: Number(hour) as DailyHour })}
              />
              <Choices
                label="Cuántas veces al día"
                options={timesOptions}
                value={String(times)}
                onChange={(value) => change({ times: Number(value) as DailyTimes })}
                segmented
              />
            </View>
          </Appear>
        )}
      </View>
      {monthly.map(({ key, ...text }) => (
        <Card key={key}>
          <SwitchRow
            {...text}
            value={settings[key]}
            onChange={(on) => flip(on, () => change({ [key]: on }))}
          />
        </Card>
      ))}
      {canUpdate && (
        <Card>
          <SwitchRow
            label="Versiones nuevas"
            detail="Una vez al día, hasta que actualices. También con Nuvora cerrada."
            value={announceUpdates}
            onChange={(on) =>
              flip(on, () => {
                setPreferences({ announceUpdates: on });
                watchUpdates(on).catch(() => {});
              })
            }
          />
        </Card>
      )}
      {denied && (
        <View className="gap-3">
          <FormError message="Tu teléfono no permite los avisos de Nuvora. Actívalos en sus ajustes y vuelve a intentarlo." />
          <Button
            label="Abrir ajustes"
            variant="secondary"
            onPress={() => Linking.openSettings()}
          />
        </View>
      )}
      <Button label="Probar aviso" variant="secondary" onPress={test} />
      <Text variant="small" color="textSecondary">
        Los avisos nunca muestran valores.
      </Text>
    </View>
  );
}
