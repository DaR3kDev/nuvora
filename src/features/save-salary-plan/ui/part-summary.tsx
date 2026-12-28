import IconChevronDown from '@tabler/icons-react-native/IconChevronDown';
import IconChevronUp from '@tabler/icons-react-native/IconChevronUp';
import { View } from 'react-native';

import { formatMoney, formatPercent } from '~/shared/lib';
import { Glide, Icon, List, ListRow, Text } from '~/shared/ui';

import type { PlanValues } from '../model/values';

type SummaryProps = {
  part: PlanValues['parts'][number];
  percent: number;
  /** Missing while there is nothing to share out. */
  amount: number | null;
  open: boolean;
  onPress: () => void;
};

/** A part in one line, which opens its fields. */
export function PartSummary({ part, percent, amount, open, onPress }: SummaryProps) {
  return (
    <List>
      <ListRow
        title={part.name.trim() || 'Parte nueva'}
        detail={`${formatPercent(percent)} % · ${part.kind === 'save' ? 'Para ahorrar' : 'Para gastar'}`}
        trailing={
          <View className="flex-row items-center gap-2">
            {amount !== null && <Text variant="amount">{formatMoney(amount)}</Text>}
            <Icon icon={open ? IconChevronUp : IconChevronDown} size={20} color="textSecondary" />
          </View>
        }
        onPress={onPress}
      />
    </List>
  );
}

function sharedText(percent: number, left: number | null) {
  if (percent > 100) {
    return `Las partes suman ${formatPercent(percent)} %. Baja ${formatPercent(percent - 100)} % para poder guardar.`;
  }
  if (percent === 100) return 'Repartiste el 100 %';
  const money = left === null ? '' : `: ${formatMoney(left)}`;
  return `Repartiste el ${formatPercent(percent)} %. Queda ${formatPercent(100 - percent)} % libre${money}.`;
}

/** How much of the salary has a part, and what is `left` of it. */
export function SharedSoFar({ percent, left }: { percent: number; left: number | null }) {
  return (
    <Glide>
      <Text color={percent > 100 ? 'expense' : 'textSecondary'}>{sharedText(percent, left)}</Text>
    </Glide>
  );
}
