import { StyleSheet, View } from 'react-native';
import { useMoney } from '~/shared/lib';
import { ProgressBar, Text } from '~/shared/ui';

import { goalPercent } from '../model/pocket';

type Props = { balance: number; goalAmount: number | null };

/** How far a pocket is from its goal. Shows nothing for pockets without one. */
export function PocketProgress({ balance, goalAmount }: Props) {
  const money = useMoney();
  if (goalAmount === null) return null;
  const percent = goalPercent(balance, goalAmount);
  return (
    <View style={styles.progress}>
      <ProgressBar percent={percent} label="Progreso de la meta" />
      <Text variant="small" color="textSecondary">
        {percent} % de {money(goalAmount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ progress: { gap: 8 } });
