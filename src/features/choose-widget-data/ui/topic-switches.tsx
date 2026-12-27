import { StyleSheet, Switch, View } from 'react-native';

import {
  toggleTopic,
  type WidgetSettings,
  type WidgetTopic,
  widgetTopics,
} from '~/entities/home-widgets';
import { Spacing, useTheme } from '~/shared/theme';
import { Text } from '~/shared/ui';

const topics: Record<WidgetTopic, { label: string; detail: string }> = {
  balance: { label: 'Saldo', detail: 'Lo disponible y lo que hay en cada cajita.' },
  salary: {
    label: 'Reparto del salario',
    detail: 'Cuánto aportar o gastar en cada parte y cómo vas.',
  },
  expenses: { label: 'Gastos del mes', detail: 'El total y las categorías con más gasto.' },
  goals: { label: 'Metas de ahorro', detail: 'El avance de cada cajita con meta.' },
  favorites: { label: 'Cajitas favoritas', detail: 'El saldo de las cajitas que elijas.' },
};

export function TopicSwitches({ settings }: { settings: WidgetSettings }) {
  const theme = useTheme();
  return (
    <View className="gap-4">
      {widgetTopics.map((topic) => (
        <View key={topic} style={styles.row}>
          <View style={styles.text}>
            <Text>{topics[topic].label}</Text>
            <Text variant="small" color="textSecondary">
              {topics[topic].detail}
            </Text>
          </View>
          <Switch
            accessibilityLabel={topics[topic].label}
            value={settings.shown.includes(topic)}
            onValueChange={() => toggleTopic(settings.userId, topic)}
            trackColor={{ true: theme.accent, false: theme.border }}
            thumbColor={theme.surface}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 56 },
  text: { flex: 1 },
});
