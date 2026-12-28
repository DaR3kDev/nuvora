import IconCheck from '@tabler/icons-react-native/IconCheck';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';

import { useMoney } from '~/shared/lib';
import { useTheme } from '~/shared/theme';
import { Falling, Flag, Icon, Landed, Lid, Raised, RiseTo } from '~/shared/ui';

import { goalPercent } from '../model/pocket';
import { usePocketPaint } from './pocket-look';

type Props = {
  id: string;
  balance: number;
  goalAmount: number | null;
  /** See `toneOf`. */
  tone: number;
  height: number;
  /** Shows what happens to it: a coin that falls in, and a flag once the goal is reached. */
  lively?: boolean;
};

/** Without a goal there is no level to show: only whether it holds something. */
const SOME = 24;

/**
 * A pocket as what it is: a box that fills up to its goal, and gets its lid once it is reached. Only
 * a drawing: whoever uses it writes the percent next to it.
 */
export function PocketBox({ id, balance, goalAmount, tone, height, lively = false }: Props) {
  const goal = goalAmount !== null;
  const percent = goal ? goalPercent(balance, goalAmount) : balance > 0 ? SOME : 0;
  const closed = goal && percent === 100;
  const { paint, icon } = usePocketPaint(id, tone);
  const [last, setLast] = useState({ balance, closed, drops: 0, fresh: false });
  if (last.balance !== balance || last.closed !== closed) {
    setLast({
      balance,
      closed,
      drops: last.drops + (lively && balance > last.balance ? 1 : 0),
      fresh: closed && !last.closed,
    });
  }
  const theme = useTheme();
  const mark = icon ?? (closed ? IconCheck : null);
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { height }]}
    >
      {lively && closed && (
        <Raised fresh={last.fresh} style={styles.flag}>
          <Svg width={34} height={48} viewBox="-6 -98 68 98">
            <Flag x={0} y={0} pole={theme.textSecondary} />
          </Svg>
        </Raised>
      )}
      {lively && (
        <Falling drops={last.drops} style={styles.coin}>
          <View style={styles.face} />
        </Falling>
      )}
      <Lid
        closed={closed}
        drops={last.drops}
        className={`h-2 rounded-sm ${closed ? '' : 'bg-border'}`}
        style={closed && { backgroundColor: paint.backgroundColor }}
      />
      <View className="mx-1.5 flex-1 overflow-hidden rounded-b-xl bg-secondary">
        <RiseTo percent={percent} drops={last.drops}>
          <View className="flex-1" style={paint} />
        </RiseTo>
        {mark && (
          <Landed
            fresh={last.fresh && lively}
            className="absolute inset-0 items-center justify-center"
          >
            <View className="size-8 items-center justify-center rounded-full bg-background">
              <Icon icon={mark} size={18} />
            </View>
          </Landed>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Room for the lid of an open one.
  box: { paddingTop: 12 },
  flag: { position: 'absolute', top: -36, left: '58%' },
  coin: { position: 'absolute', top: 0, left: '50%', marginLeft: -10 },
  face: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: '#D99A3A',
    backgroundColor: '#F6CB72',
  },
});

/** "30 % de $ 5.000.000", or nothing for a pocket without a goal. */
export function useGoalText({ balance, goalAmount }: Pick<Props, 'balance' | 'goalAmount'>) {
  const money = useMoney();
  return goalAmount === null
    ? null
    : `${goalPercent(balance, goalAmount)} % de ${money(goalAmount)}`;
}
