import { StyleSheet, Switch, View } from 'react-native';

import { toggleFavoritePocket, type WidgetSettings } from '~/entities/home-widgets';
import { usePockets } from '~/entities/pocket';
import { Spacing, useTheme } from '~/shared/theme';
import { Card, LoadStatus, Text } from '~/shared/ui';

export function FavoritePockets({ settings }: { settings: WidgetSettings }) {
  const theme = useTheme();
  const pockets = usePockets();
  if (!pockets.data) {
    return <LoadStatus error={pockets.error?.message} onRetry={() => pockets.refetch()} />;
  }
  const available = pockets.data.filter(({ status }) => status !== 'archived');
  return (
    <View style={styles.section}>
      <Text variant="heading" accessibilityRole="header">
        Tus cajitas favoritas
      </Text>
      {available.length === 0 ? (
        <Text color="textSecondary">Cuando crees una cajita, podrás elegirla aquí.</Text>
      ) : (
        <Card>
          {available.map(({ id, name }) => (
            <View key={id} style={styles.row}>
              <Text style={styles.name}>{name}</Text>
              <Switch
                accessibilityLabel={name}
                value={settings.favoritePocketIds.includes(id)}
                onValueChange={() => toggleFavoritePocket(settings.userId, id)}
                trackColor={{ true: theme.accent, false: theme.border }}
                thumbColor={theme.surface}
              />
            </View>
          ))}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 48 },
  name: { flex: 1 },
});
