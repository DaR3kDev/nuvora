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
        <Text variant="strong" style={styles.name}>
          {name}
        </Text>
        <Text variant="amount">{formatMoney(assigned)}</Text>
      </View>
      <Text variant="small" color="textSecondary">
        {kind === 'save' ? 'Debes aportar cada mes' : 'Puedes gastar cada mes'}
      </Text>
      <ProgressBar percent={percent} label={name} />
      <View style={styles.line}>
        <Text variant="small" color="textSecondary" style={styles.name}>
          {kind === 'save' ? 'Llevas' : 'Gastaste'} {formatMoney(used)}
        </Text>
        <Text variant="small" color={exceeded ? 'expense' : 'textSecondary'}>
          {text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  part: { gap: 6 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three },
  name: { flexGrow: 1 },
});
