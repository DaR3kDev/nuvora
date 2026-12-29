import IconInfoCircle from '@tabler/icons-react-native/IconInfoCircle';
import { Pressable, StyleSheet, View } from 'react-native';

import { byBalance, type Pocket, TONE_COUNT, toneAt, usePocketPaint } from '~/entities/pocket';
import { AmountsButton } from '~/features/personalize';
import { useMoney } from '~/shared/lib';
import { type AppNavigation, useAppNavigation } from '~/shared/navigation';
import { Amount, FillTo, Glide, IconButton, Text } from '~/shared/ui';

type Props = {
  balance: number;
  /** Part of `balance` that the pockets hold. */
  reserved: number;
  /** `undefined` while they load. Their total is shown instead. */
  pockets?: Pocket[];
};

type Part = { key: string; label: string; amount: number; onPress?: () => void };

function toParts(pockets: Pocket[], navigation: AppNavigation): Part[] {
  const own = byBalance(pockets);
  // With more pockets than tones, the smallest ones share the last row.
  const shown = own.length > TONE_COUNT ? own.slice(0, TONE_COUNT - 1) : own;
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
          <View className="flex-row items-center">
            <Text color="textSecondary">Libre para gastar</Text>
            <IconButton
              label="Qué significa libre para gastar"
              icon={IconInfoCircle}
              size={18}
              color="textSecondary"
              onPress={() => navigation.navigate('Help')}
            />
          </View>
          <AmountsButton />
        </View>
        <Amount variant="display" color={available < 0 ? 'expense' : 'text'} value={available} />
      </View>
      {split && (
        <View className="overflow-hidden rounded-2xl bg-popover pt-4 pb-1">
          <View className="mx-4 mb-2 h-8 overflow-hidden rounded-md">
            <FillTo percent={100}>
              <View className="flex-1 flex-row gap-1">
                {available > 0 && <Block id="" amount={available} tone={1} />}
                {parts.map(
                  ({ key, amount }, index) =>
                    amount > 0 && <Block key={key} id={key} amount={amount} tone={toneAt(index)} />,
                )}
              </View>
            </FillTo>
          </View>
          <View>
            {parts.map(({ key, label, amount, onPress }, index) => (
              <Pressable
                key={key}
                accessibilityRole={onPress && 'button'}
                disabled={!onPress}
                onPress={onPress}
                className={`min-h-11 flex-row items-center gap-3 px-4 active:bg-secondary ${onPress ? 'hover:bg-secondary' : ''}`}
              >
                <Mark id={key} tone={toneAt(index)} />
                <Text numberOfLines={1} className="flex-1">
                  {label}
                </Text>
                <Text variant="amount">{money(amount)}</Text>
              </Pressable>
            ))}
            <View className="min-h-11 flex-row items-center gap-3 px-4">
              <Text color="textSecondary" className="flex-1">
                Total en tus cuentas
              </Text>
              <Text color="textSecondary" className="tabular-nums">
                {money(balance)}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

type PaintedProps = { /** Of its pocket, if it is one. */ id: string; tone: number };

/** Links a row to its block of the bar. */
function Mark({ id, tone }: PaintedProps) {
  const { paint } = usePocketPaint(id, tone);
  return <View className="size-2.5 rounded-sm" style={paint} />;
}

function Block({ id, amount, tone }: PaintedProps & { amount: number }) {
  const { paint } = usePocketPaint(id, tone);
  return (
    <Glide style={[styles.block, { flexGrow: amount }]}>
      <View className="flex-1 rounded-md" style={paint} />
    </Glide>
  );
}

const styles = StyleSheet.create({ block: { minWidth: 6, flexBasis: 0 } });
