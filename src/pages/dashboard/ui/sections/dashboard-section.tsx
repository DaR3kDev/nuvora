import type { Summary } from '~/entities/summary';
import type { Transaction } from '~/entities/transaction';
import { useAppNavigation } from '~/shared/navigation';
import type { HomeSection } from '~/shared/preferences';
import { Card, Section, Settling } from '~/shared/ui';
import { RecentTransactions } from '~/widgets/transaction-list';

import { BudgetsSection } from './budgets-section';
import { CategoryBreakdown } from './category-breakdown';
import { SalarySection } from './salary-section';
import { Shortcuts } from './shortcuts';
import { StreakCard } from './streak-card';

const RECENT_COUNT = 5;

type Props = {
  section: HomeSection;
  month: string;
  summary: Summary;
  transactions: Transaction[];
  /** The summary and the movements are still those of the month before. */
  pending: boolean;
};

/** One of the parts of the first screen that the person can order and hide. */
export function DashboardSection({ section, month, summary, transactions, pending }: Props) {
  const navigation = useAppNavigation();
  const { expense, expensesByCategory } = summary;
  switch (section) {
    case 'streak':
      return <StreakCard month={month} />;
    case 'shortcuts':
      return <Shortcuts />;
    case 'salary':
      return <SalarySection month={month} />;
    case 'budgets':
      return <BudgetsSection month={month} />;
    case 'categories':
      if (expensesByCategory.length === 0) return null;
      return (
        <Settling pending={pending}>
          <Section
            title="En qué gastaste"
            action={{ label: 'Comparar', onPress: () => navigation.navigate('Compare') }}
          >
            <Card>
              <CategoryBreakdown categories={expensesByCategory} total={expense} />
            </Card>
          </Section>
        </Settling>
      );
    case 'recent':
      return (
        <Settling pending={pending}>
          <Section
            title="Últimos movimientos"
            action={
              transactions.length > RECENT_COUNT
                ? {
                    label: 'Ver todos',
                    onPress: () => navigation.navigate('Tabs', { screen: 'Transactions' }),
                  }
                : undefined
            }
          >
            <RecentTransactions transactions={transactions.slice(0, RECENT_COUNT)} />
          </Section>
        </Settling>
      );
  }
}
