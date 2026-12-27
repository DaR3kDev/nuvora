import { Pressable, StyleSheet, View } from 'react-native';

import type { Pocket } from '~/entities/pocket';
import { AmountsButton } from '~/features/personalize';
import { useMoney } from '~/shared/lib';
import { type AppNavigation, useAppNavigation } from '~/shared/navigation';
import { Appear, Glide, Text } from '~/shared/ui';

/** How strong the violet of each pocket is, from the fullest one. Their count is the row limit. */
const SHADES = [0.5, 0.36, 0.26, 0.18, 0.12];

type Props = {
  balance: number;
  /** Part of `balance` that the pockets hold. */
  reserved: number;
  /** `undefined` while they load. Their total is shown instead. */
  pockets?: Pocket[];
};

type Part = { key: string; label: string; amount: number; onPress?: () => void };

function toParts(pockets: Pocket[], navigation: AppNavigation): Part[] {
  const own = pockets
    .filter(({ status }) => status !== 'archived')
    .sort((a, b) => b.balance - a.balance);
  // With more pockets than shades, the smallest ones share the last row.
  const shown = own.length > SHADES.length ? own.slice(0, SHADES.length - 1) : own;
  const rest = own.slice(shown.length);
  const parts: Part[] = shown.map(({ id, name, balance }) => ({
    key: id,
    label: name,
    amount: balance,
    onPress: () => navigation.navigate('Pocket', { id }),
  }));
  if (rest.length > 0) {
    parts.push({
      key: 'rest',
      label: `Otras ${rest.length} cajitas`,
      amount: rest.reduce((sum, { balance }) => sum + balance, 0),
      onPress: () => navigation.navigate('Tabs', { screen: 'Pockets' }),
    });
  }
  return parts;
}

/** What is free to spend, and a bar where each block is the money of one pocket. */
export function Balance({ balance, reserved, pockets }: Props) {
  const money = useMoney();
  const navigation = useAppNavigation();
  const available = balance - reserved;
  const parts = pockets
    ? toParts(pockets, navigation)
    : [{ key: 'reserved', label: 'En cajitas', amount: reserved }];
  const split = reserved > 0 || (pockets !== undefined && parts.length > 0);

  return (
    <View className="gap-4">
      <View>
        <View className="-mr-3 flex-row items-center justify-between">
          <Text color="textSecondary">Libre para gastar</Text>
          <AmountsButton />
        </View>
        <Appear key={money(available)}>
          <Text
            variant="display"
            color={available < 0 ? 'expense' : 'text'}
            adjustsFontSizeToFit
            numberOfLines={1}
          >
            {money(available)}
          </Text>
        </Appear>
      </View>
      {split && (
        <>
          <View className="h-8 flex-row gap-1">
            {available > 0 && <Block amount={available} opacity={1} />}
            {parts.map(
              ({ key, amount }, index) =>
                amount > 0 && <Block key={key} amount={amount} opacity={SHADES[index]} />,
            )}
          </View>
          <View>
            {parts.map(({ key, label, amount, onPress }, index) => (
              <Pressable
                key={key}
                accessibilityRole={onPress && 'button'}
                disabled={!onPress}
                onPress={onPress}
                className="-mx-3 min-h-11 flex-row items-center gap-3 rounded-xl px-3 active:bg-secondary"
              >
                <View
                  className="size-2.5 rounded-sm bg-primary"
                  style={{ opacity: SHADES[index] }}
                />
                <Text numberOfLines={1} className="flex-1">
                  {label}
                </Text>
                <Text variant="amount">{money(amount)}</Text>
              </Pressable>
            ))}
            <View className="min-h-11 flex-row items-center gap-3">
              <Text color="textSecondary" className="flex-1">
                Total en tus cuentas
              </Text>
              <Text color="textSecondary" className="tabular-nums">
                {money(balance)}
              </Text>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

function Block({ amount, opacity }: { amount: number; opacity: number }) {
  return (
    <Glide style={[styles.block, { flexGrow: amount }]}>
      <View className="flex-1 rounded-md bg-primary" style={{ opacity }} />
    </Glide>
  );
}

const styles = StyleSheet.create({ block: { minWidth: 6, flexBasis: 0 } });
