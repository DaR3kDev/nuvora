import { StyleSheet, View } from 'react-native';

import { formatMoney } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import { ProgressBar, Text } from '~/shared/ui';

import { type PartStatus, partProgress } from '../model/salary-plan';

/** What to put in this part, or spend from it, each month and how the month is going. */
export function PartProgress({ part }: { part: PartStatus }) {
  const { name, kind, assigned, used } = part;
  const { percent, exceeded, text } = partProgress(part);
  return (
    <View style={styles.part}>
      <View style={styles.line}>
        <Text style={styles.name}>{name}</Text>
        <Text variant="amount" color={exceeded ? 'expense' : 'text'}>
          {text}
        </Text>
      </View>
      <ProgressBar percent={percent} label={name} />
      <Text variant="small" color="textSecondary">
        {kind === 'save' ? 'Llevas' : 'Gastaste'} {formatMoney(used)} de {formatMoney(assigned)} al
        mes
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  part: { gap: 8 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three },
  name: { flexGrow: 1 },
});
