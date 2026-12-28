import type { debtEntries } from '~/entities/debt';
import { formatDay, useMoney, useToday } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { List, ListRow, Section, Text } from '~/shared/ui';

/** What the debts moved in an account, apart from its incomes and expenses. */
export function DebtEntries({ entries }: { entries: ReturnType<typeof debtEntries> }) {
  const money = useMoney();
  const today = useToday();
  const navigation = useAppNavigation();
  if (entries.length === 0) return null;
  return (
    <Section title="Deudas y préstamos">
      <List flat>
        {entries.map(({ id, debtId, title, date, change }) => (
          <ListRow
            key={id}
            title={title}
            detail={formatDay(date, today)}
            trailing={
              <Text variant="amount" color={change > 0 ? 'income' : 'text'}>
                {change > 0 ? '+ ' : ''}
                {money(Math.abs(change))}
              </Text>
            }
            onPress={() => navigation.navigate('Debt', { id: debtId })}
          />
        ))}
      </List>
    </Section>
  );
}
