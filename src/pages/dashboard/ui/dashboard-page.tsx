import { StyleSheet, View } from 'react-native';

import { usePockets } from '~/entities/pocket';
import { useChosenSummary } from '~/entities/summary';
import { useTransactions } from '~/entities/transaction';
import { useMonth } from '~/features/select-month';
import { type HomeSection, usePreferences } from '~/shared/preferences';
import {
  EmptyState,
  Loaded,
  LoadQueries,
  Logo,
  MonthPicker,
  Settling,
  StaleNotice,
  TabScreen,
} from '~/shared/ui';
import { WaitingList } from '~/widgets/outbox';

import { Balance } from './balance';
import { DashboardSection } from './dashboard-section';
import { FirstSteps } from './first-steps';
import { MonthTotals } from './month-totals';
import { Presentation } from './presentation';
import { ProfileButton } from './profile-button';

/** Useful also in a month without movements. */
const always: HomeSection[] = ['shortcuts', 'salary', 'budgets'];

export function DashboardPage() {
  const { month, setMonth } = useMonth();
  const summary = useChosenSummary(month);
  const transactions = useTransactions(month);
  const pockets = usePockets();
  const hidden = usePreferences(({ hiddenSections }) => hiddenSections);
  const guideHidden = usePreferences((preferences) => preferences.guideHidden);
  const order = usePreferences(({ sectionOrder }) => sectionOrder);
  const title = usePreferences(({ homeTitle }) => homeTitle.trim()) || 'Nuvora';
  const error = summary.error ?? transactions.error;
  const header = { title, leading: <Logo size={24} />, action: <ProfileButton /> };

  if (!summary.data || !transactions.data) {
    return (
      <TabScreen {...header}>
        {error && <MonthPicker month={month} onChange={setMonth} />}
        <LoadQueries queries={[summary, transactions]} />
      </TabScreen>
    );
  }

  const pending = summary.isPlaceholderData || transactions.isPlaceholderData;
  const { balance, reserved, accountCount, income, expense } = summary.data;
  if (accountCount === 0) {
    return (
      <TabScreen {...header}>
        <Loaded>
          <Presentation />
          <FirstSteps />
        </Loaded>
      </TabScreen>
    );
  }

  const list = transactions.data;
  const empty = list.length === 0;
  return (
    <TabScreen {...header}>
      <StaleNotice queries={[summary, transactions, pockets]} />
      <WaitingList />
      <Loaded>
        <Balance balance={balance} reserved={reserved} pockets={pockets.data} />
        {!guideHidden && <FirstSteps />}
        <View style={styles.month}>
          <MonthPicker month={month} onChange={setMonth} />
          <Settling pending={pending}>
            <MonthTotals income={income} expense={expense} />
          </Settling>
        </View>
        {order
          .filter((section) => !hidden.includes(section) && (always.includes(section) || !empty))
          .map((section) => (
            <DashboardSection
              key={section}
              section={section}
              month={month}
              summary={summary.data}
              transactions={list}
              pending={pending}
            />
          ))}
        {empty && guideHidden && (
          <EmptyState
            title="Sin movimientos este mes"
            detail="Cuando registres un ingreso o un gasto, verás aquí el resumen."
          />
        )}
      </Loaded>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  month: { gap: 4 },
});
