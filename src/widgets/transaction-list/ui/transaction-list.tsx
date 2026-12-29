import type { ReactNode } from 'react';
import { View } from 'react-native';

import { type Transaction, TransactionRow } from '~/entities/transaction';
import { type Transfer, TransferRow } from '~/entities/transfer';
import { formatDay, newestFirst, useMoney, useToday } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { Appear, List, Settling, TabListScreen, Text } from '~/shared/ui';

type Movement = Transaction | Transfer;
type Day = { key: string; items: Movement[] };

/** Both lists come sorted by date, and so does the result. */
export function withTransfers(transactions: Transaction[], transfers: Transfer[]): Movement[] {
  if (transfers.length === 0) return transactions;
  return [...transactions, ...transfers].sort(newestFirst);
}

/** Expects them sorted by date. */
function byDay(transactions: Movement[]) {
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
  const money = useMoney();
  const spent = day.items.flatMap((item) =>
    'type' in item && item.type === 'expense' ? [item.amount] : [],
  );
  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between gap-3">
        <Text variant="small" color="textSecondary">
          {formatDay(day.key, today)}
        </Text>
        {/* With only one, its row already says it. */}
        {spent.length > 1 && (
          <Text variant="small" color="textSecondary" className="tabular-nums">
            Gastaste {money(spent.reduce((sum, amount) => sum + amount, 0))}
          </Text>
        )}
      </View>
      <List flat still>
        {day.items.map((item) =>
          'fromAccountId' in item ? (
            <TransferRow
              key={item.id}
              transfer={item}
              onPress={() => navigation.navigate('Transfer', { id: item.id })}
            />
          ) : (
            <TransactionRow
              key={item.id}
              transaction={item}
              onPress={() => navigation.navigate('Transaction', { id: item.id })}
            />
          ),
        )}
      </List>
    </View>
  );
}

/** A few movements grouped by day, inside another screen. */
export function TransactionList({ transactions }: { transactions: Movement[] }) {
  const today = useToday();
  return (
    <View className="gap-6">
      {byDay(transactions).map((day) => (
        <DaySection key={day.key} day={day} today={today} />
      ))}
    </View>
  );
}

/** The last movements in one group. Each row says its day. */
export function RecentTransactions({ transactions }: { transactions: Transaction[] }) {
  const today = useToday();
  const navigation = useAppNavigation();
  return (
    <List flat>
      {transactions.map((transaction) => (
        <TransactionRow
          key={transaction.id}
          transaction={transaction}
          day={formatDay(transaction.date, today)}
          onPress={() => navigation.navigate('Transaction', { id: transaction.id })}
        />
      ))}
    </List>
  );
}

type ScreenProps = {
  title: string;
  action?: ReactNode;
  /** Next to the list, in a window with columns. */
  aside?: ReactNode;
  transactions: Movement[];
  /** Which list it is. With another one the rows change at once, instead of crossing the screen. */
  view: string;
  /** They are from another month, until the chosen one arrives. */
  pending: boolean;
  children: ReactNode;
};

/** A whole month as a tab screen. Only the days near the ones on screen are drawn. */
export function TransactionListScreen({ transactions, view, pending, ...props }: ScreenProps) {
  const today = useToday();
  return (
    <TabListScreen
      {...props}
      items={byDay(transactions).map((day, index) => ({ key: `${view} ${day.key}`, day, index }))}
      renderItem={({ day, index }) => {
        const section = (
          <Settling pending={pending}>
            <DaySection day={day} today={today} />
          </Settling>
        );
        // The first ones are always drawn. The rest come and go, and would do it again.
        return index < 6 ? <Appear>{section}</Appear> : section;
      }}
    />
  );
}
