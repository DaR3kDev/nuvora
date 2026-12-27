import { StyleSheet, View } from 'react-native';

import { formatMoney } from '~/shared/lib';
import { Radius, Spacing, useTheme } from '~/shared/theme';
import { Text } from '~/shared/ui';

type Props = { balance: number; reserved: number };

/** The total, and a line that splits it between what is free and what is set aside in pockets. */
export function BalanceCard({ balance, reserved }: Props) {
  const theme = useTheme();
  const available = balance - reserved;
  const fill = { backgroundColor: theme.onHero };
  return (
    <View style={[styles.card, { backgroundColor: theme.hero }]}>
      <View>
        <Text variant="small" color="onHero">
          Saldo total
        </Text>
        <Text variant="display" color="onHero" adjustsFontSizeToFit numberOfLines={1}>
          {formatMoney(balance)}
        </Text>
      </View>
      {reserved > 0 && (
        <View style={styles.split}>
          <View style={styles.line}>
            {available > 0 && <View style={[styles.part, fill, { flexGrow: available }]} />}
            <View style={[styles.part, styles.reserved, fill, { flexGrow: reserved }]} />
          </View>
          <View style={styles.labels}>
            <Part label="Disponible" amount={available} />
            <Part label="En cajitas" amount={reserved} end />
          </View>
        </View>
      )}
    </View>
  );
}

function Part({ label, amount, end }: { label: string; amount: number; end?: boolean }) {
  return (
    <View style={end && styles.end}>
      <Text variant="small" color="onHero">
        {label}
      </Text>
      <Text variant="amount" color="onHero">
        {formatMoney(amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.card, padding: 20, gap: Spacing.three },
  split: { gap: 12 },
  line: { flexDirection: 'row', gap: 4 },
  part: { flexBasis: 0, minWidth: 4, height: 4, borderRadius: 2 },
  reserved: { opacity: 0.45 },
  labels: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  end: { alignItems: 'flex-end' },
});
