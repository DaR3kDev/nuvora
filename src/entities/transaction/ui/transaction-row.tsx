import { CategorySymbol } from '~/entities/category/@x/transaction';
import { formatMoney } from '~/shared/lib';
import { ListRow, Text } from '~/shared/ui';

import type { Transaction } from '../model/transaction';

type Props = { transaction: Transaction; onPress: () => void };

export function TransactionRow({ transaction, onPress }: Props) {
  const { type, amount, note, categoryName, categoryIcon, accountName } = transaction;
  const income = type === 'income';
  return (
    <ListRow
      title={note || categoryName}
      detail={note ? `${categoryName}, ${accountName}` : accountName}
      leading={<CategorySymbol icon={categoryIcon} color="textSecondary" />}
      trailing={
        <Text variant="amount" color={income ? 'income' : 'text'}>
          {income ? '+' : '-'}
          {formatMoney(amount)}
        </Text>
      }
      onPress={onPress}
    />
  );
}
