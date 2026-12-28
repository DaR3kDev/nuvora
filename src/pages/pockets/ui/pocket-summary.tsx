import { StyleSheet, View } from 'react-native';

import {
  type Pocket,
  PocketBox,
  pocketStatusLabels,
  toneOf,
  useGoalText,
  usePockets,
} from '~/entities/pocket';
import { formatDate, formatPercent, useMoney } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import { Amount, Card, Text } from '~/shared/ui';

/** What a pocket holds, what it is for and how it fills up. */
export function PocketSummary({ pocket }: { pocket: Pocket }) {
  const money = useMoney();
  const pockets = usePockets();
  const goal = useGoalText(pocket);
  const { id, description, status, accountName, balance, goalAmount, deadline } = pocket;
  const { autoAmount, autoDay, incomePercent } = pocket;
  const hasDetails =
    status !== 'active' ||
    deadline !== null ||
    (goalAmount !== null && balance < goalAmount) ||
    autoAmount !== null ||
    incomePercent > 0;

  return (
    <View className="gap-4">
      <View className={`flex-row items-end gap-4 ${goalAmount === null ? '' : 'pt-6'}`}>
        <View className="flex-1">
          <Text color="textSecondary">Apartado en {accountName}</Text>
          <Amount variant="figure" value={balance} />
          {goal && <Text color="textSecondary">{goal}</Text>}
        </View>
        <View className="w-24">
          <PocketBox
            id={id}
            balance={balance}
            goalAmount={goalAmount}
            tone={toneOf(id, pockets.data)}
            height={104}
            lively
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
