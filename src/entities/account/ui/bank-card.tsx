import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { useMoney } from '~/shared/lib';
import { usePreferences } from '~/shared/preferences';
import { accentColors } from '~/shared/theme';
import { Amount, FillTo, Text } from '~/shared/ui';

import type { Account } from '../model/account';

type Props = { account: Pick<Account, 'name' | 'balance' | 'creditLimit'> };

const white = { color: '#FFFFFF' };
const soft = { color: 'rgba(255,255,255,0.82)' };

/** A credit card drawn as one: what is owed, and how much of its limit is left. */
export function BankCard({ account: { name, balance, creditLimit } }: Props) {
  const money = useMoney();
  const accent = usePreferences((preferences) => preferences.accent);
  const used = Math.max(0, -balance);
  return (
    // The dark tone of the accent in both themes: a card does not change color at night.
    <View style={[styles.card, { backgroundColor: accentColors[accent].light.accent }]}>
      <View style={StyleSheet.absoluteFill} aria-hidden>
        <Svg width="100%" height="100%" viewBox="0 0 340 200" preserveAspectRatio="xMaxYMax slice">
          <Path d="M120 200 L214 92 L252 136 L300 60 L380 200 Z" fill="#FFFFFF" opacity={0.08} />
          <Path d="M300 60 L292 104 L312 138 L300 200 H380 Z" fill="#000000" opacity={0.1} />
          <Path
            d="M214 92 L208 128 L224 156 L216 200 H280 L252 136 Z"
            fill="#000000"
            opacity={0.08}
          />
        </Svg>
      </View>
      <View className="flex-row items-center gap-3">
        <Text variant="strong" numberOfLines={1} className="flex-1" style={white}>
          {name}
        </Text>
        <Chip />
      </View>
      <View>
        <Text variant="small" style={soft}>
          {balance > 0 ? 'A favor' : 'Debes'}
        </Text>
        <Amount variant="figure" value={Math.abs(balance)} style={white} />
      </View>
      {creditLimit !== null && (
        <View className="gap-2">
          <View style={styles.track}>
            <FillTo percent={(used / creditLimit) * 100}>
              <View style={styles.used} />
            </FillTo>
          </View>
          <Text variant="small" numberOfLines={1} adjustsFontSizeToFit style={soft}>
            {used > creditLimit
              ? `Te pasaste del cupo por ${money(used - creditLimit)}`
              : `Te quedan ${money(creditLimit - used)} de ${money(creditLimit)}`}
          </Text>
        </View>
      )}
    </View>
  );
}

function Chip() {
  return (
    <Svg width={38} height={28} viewBox="0 0 38 28" aria-hidden>
      <Rect width={38} height={28} rx={6} fill="#E9C77B" />
      <Path
        d="M0 10 H12 V18 H0 M38 10 H26 V18 H38 M12 10 Q19 3 26 10 M12 18 Q19 25 26 18"
        stroke="#9A7631"
        strokeWidth={1.4}
        fill="none"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 196,
    maxWidth: 400,
    width: '100%',
    borderRadius: 20,
    padding: 20,
    gap: 16,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  used: { flex: 1, borderRadius: 3, backgroundColor: '#FFFFFF' },
});
