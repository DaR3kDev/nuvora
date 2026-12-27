import IconPencil from '@tabler/icons-react-native/IconPencil';
import { useLayoutEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  type PocketMovementType,
  PocketProgress,
  pocketStatusLabels,
  usePocket,
  usePocketMovements,
} from '~/entities/pocket';
import { formatDate, formatMoney, formatPercent } from '~/shared/lib';
import type { ScreenProps } from '~/shared/navigation';
import { Spacing } from '~/shared/theme';
import { Button, FormScreen, Icon, LoadStatus, Section, StaleNotice, Text } from '~/shared/ui';

import { MovementHistory } from './movement-history';
import { StatusActions } from './status-actions';

export function PocketPage({ route, navigation }: ScreenProps<'Pocket'>) {
  const { id } = route.params;
  const pocket = usePocket(id);
  const movements = usePocketMovements(id);
  const name = pocket.data?.name;
  const editable = pocket.data !== undefined && pocket.data.status !== 'archived';

  useLayoutEffect(() => {
    if (!name) return;
    navigation.setOptions({
      title: name,
      headerRight: editable
        ? () => <EditButton onPress={() => navigation.navigate('PocketEditor', { id })} />
        : undefined,
    });
  }, [navigation, id, name, editable]);

  if (!pocket.data || !movements.data) {
    return (
      <FormScreen>
        <LoadStatus
          error={(pocket.error ?? movements.error)?.message}
          onRetry={() => {
            pocket.refetch();
            movements.refetch();
          }}
        />
      </FormScreen>
    );
  }

  const { description, status, accountName, balance, goalAmount, deadline } = pocket.data;
  const { autoAmount, autoDay, incomePercent } = pocket.data;
  const move = (type: PocketMovementType) => navigation.navigate('PocketMove', { id, type });
  const receives = status === 'active' || status === 'paused';

  return (
    <FormScreen>
      <StaleNotice queries={[pocket, movements]} />
      <View className="gap-4">
        <View>
          <Text color="textSecondary">Apartado en {accountName}</Text>
          <Text variant="display" adjustsFontSizeToFit numberOfLines={1}>
            {formatMoney(balance)}
          </Text>
        </View>
        <PocketProgress balance={balance} goalAmount={goalAmount} />
        {description ? <Text>{description}</Text> : null}
        <View>
          {status !== 'active' && <Detail label="Estado" value={pocketStatusLabels[status]} />}
          {deadline && <Detail label="Fecha límite" value={formatDate(deadline)} />}
          {goalAmount !== null && balance < goalAmount && (
            <Detail label="Falta" value={formatMoney(goalAmount - balance)} />
          )}
          {autoAmount !== null && (
            <Detail label={`Aporte del día ${autoDay}`} value={formatMoney(autoAmount)} />
          )}
          {incomePercent > 0 && (
            <Detail label="De cada ingreso" value={`${formatPercent(incomePercent)} %`} />
          )}
        </View>
      </View>
      <View style={styles.actions}>
        {receives && <Button label="Aportar" onPress={() => move('deposit')} />}
        {balance > 0 && (
          <>
            <Button label="Retirar" variant="secondary" onPress={() => move('withdrawal')} />
            <Button label="Trasladar" variant="secondary" onPress={() => move('transfer')} />
          </>
        )}
      </View>
      <Section title="Historial">
        <MovementHistory pocketId={id} movements={movements.data} />
      </Section>
      <StatusActions pocket={pocket.data} />
    </FormScreen>
  );
}

function EditButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Editar cajita"
      onPress={onPress}
      className="size-12 items-center justify-center rounded-full active:bg-secondary"
    >
      <Icon icon={IconPencil} size={22} />
    </Pressable>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <Text color="textSecondary">{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  detail: {
    minHeight: 36,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
});
