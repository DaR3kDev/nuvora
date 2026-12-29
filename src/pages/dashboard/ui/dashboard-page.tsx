import { StyleSheet, View } from 'react-native';

import { useChosenBudgets } from '~/entities/budget';
import { usePockets } from '~/entities/pocket';
import { useChosenSalaryMonth } from '~/entities/salary-plan';
import { useSession } from '~/entities/session';
import { useChosenSummary } from '~/entities/summary';
import { useTransactions } from '~/entities/transaction';
import { useMonth } from '~/features/select-month';
import { ReminderOffer } from '~/features/set-reminders';
import { UpdateNotice } from '~/features/update-app';
import { type HomeSection, usePreferences } from '~/shared/preferences';
import {
  Columns,
  EmptyState,
  Loaded,
  LoadQueries,
  LoadStatus,
  Logo,
  MonthPicker,
  Settling,
  StaleNotice,
  TabScreen,
  useScreenSize,
} from '~/shared/ui';
import { WaitingList } from '~/widgets/outbox';

import { Balance } from './balance';
import { FirstSteps } from './first-steps';
import { MonthClosed } from './month-closed';
import { MonthTotals } from './month-totals';
import { Presentation } from './presentation';
import { ProfileButton } from './profile-button';
import { DashboardSection } from './sections/dashboard-section';

/** Useful also in a month without movements. */
const always: HomeSection[] = ['streak', 'shortcuts', 'salary', 'budgets'];

/** In two columns, these stay under the totals, so both are about as tall. */
const underTotals: HomeSection[] = ['streak', 'shortcuts', 'recent'];

export function DashboardPage() {
  const { user } = useSession();
  const { month, setMonth } = useMonth();
  const summary = useChosenSummary(month);
  const transactions = useTransactions(month);
  const pockets = usePockets();
  const hidden = usePreferences(({ hiddenSections }) => hiddenSections);
  const budgets = useChosenBudgets(month, !hidden.includes('budgets'));
  const salary = useChosenSalaryMonth(month, !hidden.includes('salary'));
  const guideHidden = usePreferences((preferences) => preferences.guideHidden);
  const order = usePreferences(({ sectionOrder }) => sectionOrder);
  const { beside: framed, columns } = useScreenSize();
  // The side of a wide window already has the name, the logo and the profile.
  const title =
    usePreferences(({ homeTitle }) => homeTitle.trim()) || (framed ? 'Inicio' : 'Nuvora');
  const error = summary.error ?? transactions.error;
  const header = framed
    ? { title }
    : { title, leading: <Logo size={30} />, action: <ProfileButton /> };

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
        <UpdateNotice />
        <Loaded>
          <Columns main={<Presentation />} aside={<FirstSteps />} />
        </Loaded>
      </TabScreen>
    );
  }

  const list = transactions.data;
  const empty = list.length === 0;
  const chosen = order.filter(
    (section) => !hidden.includes(section) && (always.includes(section) || !empty),
  );
  // One that arrives late would push down the ones after it, just as they are being read.
  const late = { budgets: budgets.isLoading, salary: salary.isLoading } as Partial<
    Record<HomeSection, boolean>
  >;
  const upToLate = (list: HomeSection[]) => {
    const first = list.findIndex((section) => late[section]);
    return first === -1 ? list : list.slice(0, first);
  };
  const sections = columns ? chosen : upToLate(chosen);
  const first = columns ? sections.filter((section) => underTotals.includes(section)) : sections;
  const rest = columns ? sections.filter((section) => !underTotals.includes(section)) : [];
  const restReady = !rest.some((section) => late[section]);
  const draw = (section: HomeSection) => (
    <DashboardSection
      key={section}
      section={section}
      month={month}
      summary={summary.data}
      transactions={list}
      pending={pending}
    />
  );
  return (
    <TabScreen {...header}>
      <StaleNotice queries={[summary, transactions, pockets]} />
      <WaitingList />
      <UpdateNotice />
      <MonthClosed />
      {/* One thing at a time: first, learning to use the app. */}
      {guideHidden && user && <ReminderOffer userId={user.id} />}
      <Loaded>
        <Columns
          main={
            <>
              <Balance balance={balance} reserved={reserved} pockets={pockets.data} />
              {!guideHidden && <FirstSteps />}
              <View style={styles.month}>
                <MonthPicker month={month} onChange={setMonth} />
                <Settling pending={pending}>
                  <MonthTotals income={income} expense={expense} />
                </Settling>
              </View>
              {first.map(draw)}
            </>
          }
          aside={
            rest.length > 0 &&
            (restReady ? rest.map(draw) : <LoadStatus onRetry={budgets.refetch} />)
          }
          end={
            empty &&
            guideHidden && (
              <EmptyState
                title="Sin movimientos este mes"
                detail="Cuando registres un ingreso o un gasto, verás aquí el resumen."
              />
            )
          }
        />
      </Loaded>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  month: { gap: 4 },
});
