import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePockets } from '~/entities/pocket';
import { Avatar, useSession } from '~/entities/session';
import { useChosenSummary } from '~/entities/summary';
import { useTransactions } from '~/entities/transaction';
import { useMonth } from '~/features/select-month';
import { useAppNavigation } from '~/shared/navigation';
import { usePreferences } from '~/shared/preferences';
import {
  Button,
  EmptyState,
  Loaded,
  LoadStatus,
  Logo,
  MonthPicker,
  Section,
  Settling,
  StaleNotice,
  TabScreen,
  usePressScale,
} from '~/shared/ui';
import { TransactionList } from '~/widgets/transaction-list';

import { Balance } from './balance';
import { CategoryBreakdown } from './category-breakdown';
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
  const error = summary.error ?? transactions.error;
  const header = { title: 'Nuvora', leading: <Logo size={24} />, action: <ProfileButton /> };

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
          <EmptyState
            title="Empieza por tu primera cuenta"
            detail="Puede ser tu billetera o tu banco. Luego registras en ella tus ingresos y gastos."
          />
          <Button
            label="Crear cuenta"
            onPress={() => navigation.navigate('Account', { id: 'new' })}
          />
        </Loaded>
      </TabScreen>
    );
  }

  return (
    <TabScreen {...header}>
      <StaleNotice queries={[summary, transactions, pockets]} />
      <Loaded>
        <Balance balance={balance} reserved={reserved} pockets={pockets.data} />
        <View style={styles.month}>
          <MonthPicker month={month} onChange={setMonth} />
          <Settling pending={pending}>
            <MonthTotals income={income} expense={expense} />
          </Settling>
        </View>
        {!hidden.includes('salary') && <SalarySection month={month} />}
        <Settling pending={pending} style={styles.details}>
          {transactions.data.length === 0 ? (
            <EmptyState
              title="Sin movimientos este mes"
              detail="Cuando registres un ingreso o un gasto, verás aquí el resumen."
            />
          ) : (
            <>
              {!hidden.includes('categories') && expensesByCategory.length > 0 && (
                <Section
                  title="En qué gastaste"
                  action={{ label: 'Comparar', onPress: () => navigation.navigate('Compare') }}
                >
                  <CategoryBreakdown categories={expensesByCategory} total={expense} />
                </Section>
              )}
              {!hidden.includes('recent') && (
                <Section
                  title="Últimos movimientos"
                  action={
                    transactions.data.length > RECENT_COUNT
                      ? {
                          label: 'Ver todos',
                          onPress: () => navigation.navigate('Tabs', { screen: 'Transactions' }),
                        }
                      : undefined
                  }
                >
                  <TransactionList transactions={transactions.data.slice(0, RECENT_COUNT)} />
                </Section>
              )}
            </>
          )}
        </Settling>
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
  details: { gap: 40 },
});
