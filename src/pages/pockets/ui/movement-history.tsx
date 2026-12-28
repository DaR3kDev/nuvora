import { StyleSheet, View } from 'react-native';

import type { PocketMovement } from '~/entities/pocket';
import { formatDay, useMoney, useToday } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import { Card, Glide, Text } from '~/shared/ui';

type Props = { pocketId: string; movements: PocketMovement[] };

function describe(movement: PocketMovement, received: boolean) {
  if (movement.origin === 'income') return 'Parte de un ingreso';
  if (movement.origin === 'schedule') return 'Aporte mensual';
  if (movement.origin === 'reversal') return 'Ajuste por un ingreso corregido';
  if (movement.type === 'transfer') {
    return received ? `Traslado desde ${movement.fromName}` : `Traslado a ${movement.toName}`;
  }
  return received ? 'Aporte' : 'Retiro';
}

export function MovementHistory({ pocketId, movements }: Props) {
  const money = useMoney();
  const today = useToday();
  if (movements.length === 0) {
    return <Text color="textSecondary">Aquí verás cada aporte, retiro y traslado.</Text>;
  }
  return (
    <Card>
      <View className="gap-4">
        {movements.map((movement) => {
          const received = movement.toPocketId === pocketId;
          const day = formatDay(movement.date, today);
          return (
            <Glide key={movement.id} style={styles.row}>
              <View style={styles.text}>
                <Text>{describe(movement, received)}</Text>
                <Text variant="small" color="textSecondary">
                  {movement.note ? `${day}, ${movement.note}` : day}
                </Text>
              </View>
              <Text variant="amount" color={received ? 'income' : 'text'}>
                {money(received ? movement.amount : -movement.amount)}
              </Text>
            </Glide>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  text: { flex: 1 },
});
