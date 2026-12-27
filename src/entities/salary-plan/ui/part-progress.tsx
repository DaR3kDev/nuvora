import { StyleSheet, View } from 'react-native';

import { formatMoney } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import { ProgressBar, Text } from '~/shared/ui';

import type { PartKind, PartStatus } from '../model/salary-plan';

function statusText(kind: PartKind, left: number) {
  if (kind === 'save') return left > 0 ? `Faltan ${formatMoney(left)}` : 'Meta cumplida';
  return left >= 0 ? `Quedan ${formatMoney(left)}` : `Te pasaste por ${formatMoney(-left)}`;
}

export function PartProgress({ part }: { part: PartStatus }) {
  const { name, kind, assigned, used } = part;
  const left = assigned - used;
  const percent = assigned > 0 ? Math.min(100, (used / assigned) * 100) : used > 0 ? 100 : 0;
  return (
    <View style={styles.part}>
      <View style={styles.line}>
        <Text variant="strong" style={styles.name}>
          {name}
        </Text>
        <Text variant="small" color={kind === 'spend' && left < 0 ? 'expense' : 'textSecondary'}>
          {statusText(kind, left)}
        </Text>
      </View>
      <ProgressBar percent={percent} label={name} />
      <Text variant="small" color="textSecondary">
        {formatMoney(used)} de {formatMoney(assigned)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  part: { gap: 6 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three },
  name: { flexGrow: 1 },
});
