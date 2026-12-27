import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { type Transaction, TransactionRow } from '~/entities/transaction';
import { formatDay } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import { List, Text } from '~/shared/ui';

/** Movements on one surface, with a divider between days. Expects them sorted by date. */
export function TransactionList({ transactions }: { transactions: Transaction[] }) {
  const days: { date: string; items: Transaction[] }[] = [];
  for (const transaction of transactions) {
    const last = days.at(-1);
    if (last?.date === transaction.date) last.items.push(transaction);
    else days.push({ date: transaction.date, items: [transaction] });
  }

  return (
    <List>
      {days.map(({ date, items }) => (
        <View key={date} style={styles.day}>
          <Text variant="small" color="textSecondary" style={styles.date}>
            {formatDay(date)}
          </Text>
          {items.map((transaction) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              onPress={() =>
                router.push({ pathname: '/transaction/[id]', params: { id: transaction.id } })
              }
            />
          ))}
        </View>
      ))}
    </List>
  );
}

const styles = StyleSheet.create({
  day: { paddingTop: Spacing.three },
  date: { paddingHorizontal: 20 },
});
