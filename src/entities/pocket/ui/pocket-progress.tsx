import { StyleSheet, View } from 'react-native';
import { formatMoney } from '~/shared/lib';
import { ProgressBar, Text } from '~/shared/ui';

import { goalPercent } from '../model/pocket';

type Props = { balance: number; goalAmount: number | null };

/** How far a pocket is from its goal. Shows nothing for pockets without one. */
export function PocketProgress({ balance, goalAmount }: Props) {
  if (goalAmount === null) return null;
  const percent = goalPercent(balance, goalAmount);
  return (
    <View style={styles.progress}>
      <ProgressBar percent={percent} label="Progreso de la meta" />
      <Text variant="small" color="textSecondary">
        {percent} % de {formatMoney(goalAmount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ progress: { gap: 8 } });
