import { router } from 'expo-router';
import { View } from 'react-native';

import { type Transaction, TransactionRow } from '~/entities/transaction';
import { formatDay } from '~/shared/lib';
import { List, Text } from '~/shared/ui';

/** Movements grouped by day. Expects them sorted by date. */
export function TransactionList({ transactions }: { transactions: Transaction[] }) {
  const days: { date: string; items: Transaction[] }[] = [];
  for (const transaction of transactions) {
    const last = days.at(-1);
    if (last?.date === transaction.date) last.items.push(transaction);
    else days.push({ date: transaction.date, items: [transaction] });
  }

  return (
    <View className="gap-6">
      {days.map(({ date, items }) => (
        <View key={date} className="gap-3">
          <Text variant="small" color="textSecondary">
            {formatDay(date)}
          </Text>
          <List>
            {items.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                onPress={() =>
                  router.push({ pathname: '/transaction/[id]', params: { id: transaction.id } })
                }
              />
            ))}
          </List>
        </View>
      ))}
    </View>
  );
}
