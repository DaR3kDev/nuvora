import { CategorySymbol } from '~/entities/category/@x/transaction';
import { useMoney } from '~/shared/lib';
import { ListRow, RowIcon, Text } from '~/shared/ui';

import type { Transaction } from '../model/transaction';

type Props = {
  transaction: Transaction;
  /** Takes the place of its category and account, where no title above says it. */
  day?: string;
  onPress: () => void;
};

export function TransactionRow({ transaction, day, onPress }: Props) {
  const money = useMoney();
  const { type, amount, note, categoryName, categoryIcon, accountName } = transaction;
  const income = type === 'income';
  return (
    <ListRow
      title={note || categoryName}
      detail={day ?? (note ? `${categoryName}, ${accountName}` : accountName)}
      leading={
        <RowIcon>
          <CategorySymbol icon={categoryIcon} color="textSecondary" />
        </RowIcon>
      }
      trailing={
        <Text variant="amount" color={income ? 'income' : 'text'}>
          {income && '+ '}
          {money(amount)}
        </Text>
      }
      onPress={onPress}
    />
  );
}
