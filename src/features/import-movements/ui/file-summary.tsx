import { View } from 'react-native';

import type { ImportedRow } from '~/entities/transaction';
import { countOf, useMoney } from '~/shared/lib';
import { Text } from '~/shared/ui';

/** The file that was picked, with how much comes in and goes out. */
export function FileSummary({ name, rows }: { name: string; rows: ImportedRow[] }) {
  const money = useMoney();
  const totalOf = (type: ImportedRow['type']) =>
    rows.reduce((sum, row) => (row.type === type ? sum + row.amount : sum), 0);
  const [income, expense] = [totalOf('income'), totalOf('expense')];
  const parts = [
    countOf(rows.length, 'movimiento', 'movimientos'),
    income > 0 && `entran ${money(income)}`,
    expense > 0 && `salen ${money(expense)}`,
  ];
  return (
    <View className="gap-1">
      <Text variant="heading" numberOfLines={2}>
        {name}
      </Text>
      <Text color="textSecondary">{parts.filter(Boolean).join(', ')}</Text>
    </View>
  );
}
