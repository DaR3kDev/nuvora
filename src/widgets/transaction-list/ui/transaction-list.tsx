import type { ReactNode } from 'react';
import { View } from 'react-native';

import { type Transaction, TransactionRow } from '~/entities/transaction';
import { formatDay, useToday } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { List, Settling, TabListScreen, Text } from '~/shared/ui';

type Day = { key: string; items: Transaction[] };

/** Expects them sorted by date. */
function byDay(transactions: Transaction[]) {
  const days: Day[] = [];
  for (const transaction of transactions) {
    const last = days.at(-1);
    if (last?.key === transaction.date) last.items.push(transaction);
    else days.push({ key: transaction.date, items: [transaction] });
  }
  return days;
}

function DaySection({ day, today }: { day: Day; today: string }) {
  const navigation = useAppNavigation();
  return (
    <View className="gap-3">
      <Text variant="small" color="textSecondary">
        {formatDay(day.key, today)}
      </Text>
      <List>
        {day.items.map((transaction) => (
          <TransactionRow
            key={transaction.id}
            transaction={transaction}
            onPress={() => navigation.navigate('Transaction', { id: transaction.id })}
          />
        ))}
      </List>
    </View>
  );
}

/** A few movements grouped by day, inside another screen. */
export function TransactionList({ transactions }: { transactions: Transaction[] }) {
  const today = useToday();
  return (
    <View className="gap-6">
      {byDay(transactions).map((day) => (
        <DaySection key={day.key} day={day} today={today} />
      ))}
    </View>
  );
}

type ScreenProps = {
  title: string;
  transactions: Transaction[];
  /** They are from another month, until the chosen one arrives. */
  pending: boolean;
  children: ReactNode;
};

/** A whole month as a tab screen. Only the days near the ones on screen are drawn. */
export function TransactionListScreen({ transactions, pending, ...props }: ScreenProps) {
  const today = useToday();
  return (
    <TabListScreen
      {...props}
      items={byDay(transactions)}
      renderItem={(day) => (
        <Settling pending={pending}>
          <DaySection day={day} today={today} />
        </Settling>
      )}
    />
  );
}
