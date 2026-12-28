import { useState } from 'react';
import { Linking, View } from 'react-native';

import {
  askToNotify,
  type DailyHour,
  dailyHours,
  setReminders,
  useReminderSettings,
} from '~/entities/reminders';
import { Appear, Button, Card, Choices, FormError, SwitchRow } from '~/shared/ui';

const DEFAULT_HOUR: DailyHour = 20;

const hourOptions = dailyHours.map((hour) => ({
  value: String(hour),
  label: hour === 12 ? '12 m.' : hour < 12 ? `${hour} a. m.` : `${hour - 12} p. m.`,
}));

type Changes = Parameters<typeof setReminders>[1];

export function ReminderSwitches({ userId }: { userId: string }) {
  const { payments, daily } = useReminderSettings(userId);
  const [denied, setDenied] = useState(false);

  async function turnOn(changes: Changes) {
    const allowed = await askToNotify().catch(() => false);
    setDenied(!allowed);
    if (allowed) setReminders(userId, changes);
  }

  return (
    <View className="gap-3">
      <Card>
        <SwitchRow
          label="Pagos próximos"
          detail="Repeticiones, deudas y tarjetas. El día antes, a las 9 a. m."
          value={payments}
          onChange={(on) =>
            on ? turnOn({ payments: true }) : setReminders(userId, { payments: on })
          }
        />
      </Card>
      <View className="gap-3">
        <Card>
          <SwitchRow
            label="Anotar los gastos del día"
            detail="Un aviso diario, a la hora que elijas."
            value={daily !== null}
            onChange={(on) =>
              on ? turnOn({ daily: DEFAULT_HOUR }) : setReminders(userId, { daily: null })
            }
          />
        </Card>
        {daily !== null && (
          <Appear>
            <Choices
              label="Hora del aviso diario"
              options={hourOptions}
              value={String(daily)}
              onChange={(hour) => setReminders(userId, { daily: Number(hour) as DailyHour })}
            />
          </Appear>
        )}
      </View>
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
    </View>
  );
}
