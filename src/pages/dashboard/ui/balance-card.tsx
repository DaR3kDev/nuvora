import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Pocket } from '~/entities/pocket';
import { formatMoney } from '~/shared/lib';
import { Radius, Spacing, useTheme } from '~/shared/theme';
import { Text } from '~/shared/ui';

/** With more pockets than this, the smallest ones share the last row. */
const MAX_ROWS = 5;

type Props = {
  balance: number;
  /** Part of `balance` that the pockets hold. */
  reserved: number;
  /** `undefined` while they load. Their total is shown instead. */
  pockets?: Pocket[];
};

/** The total, split between what is free and what each pocket holds. */
export function BalanceCard({ balance, reserved, pockets }: Props) {
  const theme = useTheme();
  const available = balance - reserved;
  const fill = { backgroundColor: theme.onHero };

  const own = (pockets ?? [])
    .filter(({ status }) => status !== 'archived')
    .sort((a, b) => b.balance - a.balance);
  const shown = own.length > MAX_ROWS ? own.slice(0, MAX_ROWS - 1) : own;
  const rest = own.slice(shown.length);
  const restBalance = rest.reduce((sum, pocket) => sum + pocket.balance, 0);
  const segments = pockets ? [...shown.map((pocket) => pocket.balance), restBalance] : [reserved];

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
      {(reserved > 0 || own.length > 0) && (
        <View>
          <View style={styles.line}>
            {available > 0 && <View style={[styles.part, fill, { flexGrow: available }]} />}
            {segments.map(
              (amount, index) =>
                amount > 0 && (
                  <View
                    // biome-ignore lint/suspicious/noArrayIndexKey: a segment is only its position
                    key={index}
                    style={[styles.part, styles.reserved, fill, { flexGrow: amount }]}
                  />
                ),
            )}
          </View>
          <Row label="Disponible" amount={available} />
          {!pockets && <Row label="En cajitas" amount={reserved} />}
          {shown.map(({ id, name, balance: amount }) => (
            <Row
              key={id}
              label={name}
              amount={amount}
              onPress={() => router.push({ pathname: '/pocket/[id]', params: { id } })}
            />
          ))}
          {rest.length > 0 && (
            <Row
              label={`Otras ${rest.length} cajitas`}
              amount={restBalance}
              onPress={() => router.navigate('/pockets')}
            />
          )}
        </View>
      )}
    </View>
  );
}

type RowProps = { label: string; amount: number; onPress?: () => void };

function Row({ label, amount, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole={onPress && 'button'}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text color="onHero" numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      <Text variant="amount" color="onHero">
        {formatMoney(amount)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: Spacing.three,
  },
  line: { flexDirection: 'row', gap: 4, marginBottom: Spacing.two },
  part: { flexBasis: 0, minWidth: 4, height: 4, borderRadius: 2 },
  reserved: { opacity: 0.45 },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  label: { flex: 1 },
  pressed: { opacity: 0.6 },
});
