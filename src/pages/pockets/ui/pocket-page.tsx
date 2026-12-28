import IconPencil from '@tabler/icons-react-native/IconPencil';
import { useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  PocketBox,
  type PocketMovementType,
  pocketStatusLabels,
  toneOf,
  useGoalText,
  usePocket,
  usePocketMovements,
  usePockets,
} from '~/entities/pocket';
import { PocketLookSetting } from '~/features/personalize';
import { formatDate, formatPercent, useMoney } from '~/shared/lib';
import type { ScreenProps } from '~/shared/navigation';
import { Spacing } from '~/shared/theme';
import {
  Appear,
  Card,
  Disclosure,
  FormScreen,
  IconButton,
  Loaded,
  LoadStatus,
  Section,
  StaleNotice,
  Text,
} from '~/shared/ui';
import { MovementHistory } from './movement-history';
import { PocketActions } from './pocket-actions';
import { StatusActions } from './status-actions';

export function PocketPage({ route, navigation }: ScreenProps<'Pocket'>) {
  const money = useMoney();
  const { id } = route.params;
  const pocket = usePocket(id);
  const movements = usePocketMovements(id);
  const pockets = usePockets();
  const goal = useGoalText(pocket.data ?? { balance: 0, goalAmount: null });
  const [styling, setStyling] = useState(false);
  const name = pocket.data?.name;
  const editable = pocket.data !== undefined && pocket.data.status !== 'archived';

  useLayoutEffect(() => {
    if (!name) return;
    navigation.setOptions({
      title: name,
      headerRight: editable
        ? () => (
            <IconButton
              label="Editar cajita"
              icon={IconPencil}
              onPress={() => navigation.navigate('PocketEditor', { id })}
            />
          )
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
  const hasDetails =
    status !== 'active' ||
    deadline !== null ||
    (goalAmount !== null && balance < goalAmount) ||
    autoAmount !== null ||
    incomePercent > 0;
  const receives = status === 'active' || status === 'paused';

  return (
    <FormScreen>
      <StaleNotice queries={[pocket, movements]} />
      <Loaded>
        <View className="gap-4">
          <View className="flex-row items-end gap-4">
            <View className="flex-1">
              <Text color="textSecondary">Apartado en {accountName}</Text>
              <Appear key={balance}>
                <Text variant="figure" adjustsFontSizeToFit numberOfLines={1}>
                  {money(balance)}
                </Text>
              </Appear>
              {goal && <Text color="textSecondary">{goal}</Text>}
            </View>
            <View className="w-24">
              <PocketBox
                id={id}
                balance={balance}
                goalAmount={goalAmount}
                tone={toneOf(id, pockets.data)}
                height={104}
              />
            </View>
          </View>
          {description ? <Text>{description}</Text> : null}
          {hasDetails && (
            <Card>
              {status !== 'active' && <Detail label="Estado" value={pocketStatusLabels[status]} />}
              {deadline && <Detail label="Fecha límite" value={formatDate(deadline)} />}
              {goalAmount !== null && balance < goalAmount && (
                <Detail label="Falta" value={money(goalAmount - balance)} />
              )}
              {autoAmount !== null && (
                <Detail label={`Aporte del día ${autoDay}`} value={money(autoAmount)} />
              )}
              {incomePercent > 0 && (
                <Detail label="De cada ingreso" value={`${formatPercent(incomePercent)} %`} />
              )}
            </Card>
          )}
        </View>
        <PocketActions receives={receives} hasMoney={balance > 0} onMove={move} />
        <Section title="Historial">
          <MovementHistory pocketId={id} movements={movements.data} />
        </Section>
        <View className="gap-3">
          {editable && (
            <Disclosure
              title="Aspecto"
              detail="Su color y su icono"
              open={styling}
              onToggle={() => setStyling(!styling)}
            >
              <PocketLookSetting pocketId={id} />
            </Disclosure>
          )}
          <StatusActions
            pocket={pocket.data}
            hasHistory={movements.data.length > 0}
            onDeleted={navigation.goBack}
          />
        </View>
      </Loaded>
    </FormScreen>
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
  detail: {
    minHeight: 36,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
});
