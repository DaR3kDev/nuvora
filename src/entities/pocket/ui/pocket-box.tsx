import IconCheck from '@tabler/icons-react-native/IconCheck';
import { StyleSheet, View } from 'react-native';
import { useMoney } from '~/shared/lib';
import { Icon, RiseTo } from '~/shared/ui';

import { goalPercent } from '../model/pocket';
import { usePocketPaint } from './pocket-look';

type Props = {
  id: string;
  balance: number;
  goalAmount: number | null;
  /** See `toneOf`. */
  tone: number;
  height: number;
};

/** Without a goal there is no level to show: only whether it holds something. */
const SOME = 24;

/**
 * A pocket as what it is: a box that fills up to its goal, and gets its lid once it is reached. Only
 * a drawing: whoever uses it writes the percent next to it.
 */
export function PocketBox({ id, balance, goalAmount, tone, height }: Props) {
  const goal = goalAmount !== null;
  const percent = goal ? goalPercent(balance, goalAmount) : balance > 0 ? SOME : 0;
  const closed = goal && percent === 100;
  const { paint, icon } = usePocketPaint(id, tone);
  const mark = icon ?? (closed ? IconCheck : null);
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { height }]}
    >
      <View
        className={`h-2 rounded-sm ${closed ? '' : 'bg-border'}`}
        style={closed ? { backgroundColor: paint.backgroundColor } : styles.open}
      />
      <View className="mx-1.5 flex-1 overflow-hidden rounded-b-xl bg-secondary">
        <RiseTo percent={percent}>
          <View className="flex-1" style={paint} />
        </RiseTo>
        {mark && (
          <View className="absolute inset-0 items-center justify-center">
            <View className="size-8 items-center justify-center rounded-full bg-background">
              <Icon icon={mark} size={18} />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Room for the lid of an open one.
  box: { paddingTop: 12 },
  open: { transformOrigin: 'left bottom', transform: [{ rotate: '-5deg' }] },
});

/** "30 % de $ 5.000.000", or nothing for a pocket without a goal. */
export function useGoalText({ balance, goalAmount }: Pick<Props, 'balance' | 'goalAmount'>) {
  const money = useMoney();
  return goalAmount === null
    ? null
    : `${goalPercent(balance, goalAmount)} % de ${money(goalAmount)}`;
}
