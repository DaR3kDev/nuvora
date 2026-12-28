import { Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePockets } from '~/entities/pocket';
import { Avatar, useSession } from '~/entities/session';
import { useChosenSummary } from '~/entities/summary';
import { useTransactions } from '~/entities/transaction';
import { useMonth } from '~/features/select-month';
import { useAppNavigation } from '~/shared/navigation';
import { type HomeSection, usePreferences } from '~/shared/preferences';
import {
  Card,
  EmptyState,
  Loaded,
  LoadStatus,
  Logo,
  MonthPicker,
  Section,
  Settling,
  StaleNotice,
  TabScreen,
  Text,
  usePressScale,
} from '~/shared/ui';
import { RecentTransactions } from '~/widgets/transaction-list';

import { Balance } from './balance';
import { CategoryBreakdown } from './category-breakdown';
import { FirstSteps } from './first-steps';
import { MonthTotals } from './month-totals';
import { SalarySection } from './salary-section';

const RECENT_COUNT = 5;

export function DashboardPage() {
  const navigation = useAppNavigation();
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
        <LoadStatus
          error={error?.message}
          onRetry={() => {
            summary.refetch();
            transactions.refetch();
          }}
        />
      </TabScreen>
    );
  }

  const pending = summary.isPlaceholderData || transactions.isPlaceholderData;
  const { balance, reserved, accountCount, income, expense, expensesByCategory } = summary.data;
  if (accountCount === 0) {
    return (
      <TabScreen {...header}>
        <Loaded>
          <View style={styles.welcome}>
            <Text variant="title">Mira cuánto puedes gastar de verdad</Text>
            <Text color="textSecondary">
              Anotas lo que entra y lo que sale, apartas para tus metas y Nuvora te dice cuánto
              queda libre.
            </Text>
          </View>
          <FirstSteps />
        </Loaded>
      </TabScreen>
    );
  }

  const list = transactions.data;
  const empty = list.length === 0;
  const sections: Record<HomeSection, () => ReactNode> = {
    salary: () => <SalarySection month={month} />,
    categories: () =>
      expensesByCategory.length > 0 && (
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
      ),
    recent: () => (
      <Settling pending={pending}>
        <Section
          title="Últimos movimientos"
          action={
            list.length > RECENT_COUNT
              ? {
                  label: 'Ver todos',
                  onPress: () => navigation.navigate('Tabs', { screen: 'Transactions' }),
                }
              : undefined
          }
        >
          <RecentTransactions transactions={list.slice(0, RECENT_COUNT)} />
        </Section>
      </Settling>
    ),
  };

  return (
    <TabScreen {...header}>
      <StaleNotice queries={[summary, transactions, pockets]} />
      <Loaded>
        <Balance balance={balance} reserved={reserved} pockets={pockets.data} />
        {!guideHidden && <FirstSteps />}
        <View style={styles.month}>
          <MonthPicker month={month} onChange={setMonth} />
          <Settling pending={pending}>
            <Card>
              <MonthTotals income={income} expense={expense} />
            </Card>
          </Settling>
        </View>
        {order
          .filter((section) => !hidden.includes(section) && (section === 'salary' || !empty))
          .map((section) => (
            <Fragment key={section}>{sections[section]()}</Fragment>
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

function ProfileButton() {
  const navigation = useAppNavigation();
  const { user } = useSession();
  const { style, handlers } = usePressScale();
  if (!user) return null;
  return (
    <Animated.View style={[styles.profile, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Perfil"
        onPress={() => navigation.navigate('Profile')}
        {...handlers}
        className="size-12 items-center justify-center"
      >
        <Avatar name={user.name} image={user.image} size={34} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The picture, and not the space to press it, lines up with the edge.
  profile: { marginRight: -7 },
  month: { gap: 4 },
  welcome: { gap: 8 },
});
