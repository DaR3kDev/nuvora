import { toggleFavoritePocket, type WidgetSettings } from '~/entities/home-widgets';
import { usePockets } from '~/entities/pocket';
import { Card, LoadStatus, Section, SwitchRow, Text } from '~/shared/ui';

export function FavoritePockets({ settings }: { settings: WidgetSettings }) {
  const pockets = usePockets();
  if (!pockets.data) {
    return <LoadStatus error={pockets.error?.message} onRetry={() => pockets.refetch()} />;
  }
  const available = pockets.data.filter(({ status }) => status !== 'archived');
  return (
    <Section title="Tus cajitas favoritas">
      {available.length === 0 ? (
        <Text color="textSecondary">Cuando crees una cajita, podrás elegirla aquí.</Text>
      ) : (
        <Card>
          {available.map(({ id, name }) => (
            <SwitchRow
              key={id}
              label={name}
              value={settings.favoritePocketIds.includes(id)}
              onChange={() => toggleFavoritePocket(settings.userId, id)}
            />
          ))}
        </Card>
      )}
    </Section>
  );
}
