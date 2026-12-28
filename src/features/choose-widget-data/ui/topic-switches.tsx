import { View } from 'react-native';

import {
  toggleTopic,
  type WidgetSettings,
  type WidgetTopic,
  widgetTopics,
} from '~/entities/home-widgets';
import { Card, SwitchRow } from '~/shared/ui';

const topics: Record<WidgetTopic, { label: string; detail: string }> = {
  balance: {
    label: 'Libre para gastar',
    detail: 'Lo que no está en cajitas, y lo que hay en cada cajita.',
  },
  payments: { label: 'Próximos pagos', detail: 'Lo que se repite, tus deudas y tus tarjetas.' },
  salary: {
    label: 'Reparto del salario',
    detail: 'Cuánto aportar o gastar en cada parte y cómo vas.',
  },
  expenses: {
    label: 'Gastos del mes',
    detail: 'El total y cuánto te queda en las categorías con más gasto.',
  },
  goals: { label: 'Metas de ahorro', detail: 'El avance de cada cajita con meta.' },
  favorites: { label: 'Cajitas favoritas', detail: 'El saldo de las cajitas que elijas.' },
};

export function TopicSwitches({ settings }: { settings: WidgetSettings }) {
  return (
    <Card>
      <View className="gap-4">
        {widgetTopics.map((topic) => (
          <SwitchRow
            key={topic}
            {...topics[topic]}
            value={settings.shown.includes(topic)}
            onChange={() => toggleTopic(settings.userId, topic)}
          />
        ))}
      </View>
    </Card>
  );
}
