import IconUserCircle from '@tabler/icons-react-native/IconUserCircle';
import { Pressable, StyleSheet, View } from 'react-native';

import { usePockets } from '~/entities/pocket';
import { useSummary } from '~/entities/summary';
import { useTransactions } from '~/entities/transaction';
import { useMonth } from '~/features/select-month';
import { useAppNavigation } from '~/shared/navigation';
import {
  Button,
  EmptyState,
  Icon,
  LoadStatus,
  Logo,
  MonthPicker,
  Section,
  StaleNotice,
  TabScreen,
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
  const summary = useSummary(month);
  const transactions = useTransactions(month);
  const pockets = usePockets();
  const error = summary.error ?? transactions.error;
  const header = { title: 'Nuvora', leading: <Logo size={24} />, action: <ProfileButton /> };

  if (!summary.data || !transactions.data) {
    return (
      <TabScreen {...header}>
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

  const { balance, reserved, accountCount, income, expense, expensesByCategory } = summary.data;
  if (accountCount === 0) {
    return (
      <TabScreen {...header}>
        <EmptyState
          title="Empieza por tu primera cuenta"
          detail="Puede ser tu billetera o tu banco. Luego registras en ella tus ingresos y gastos."
        />
        <Button
          label="Crear cuenta"
          onPress={() => navigation.navigate('Account', { id: 'new' })}
        />
      </TabScreen>
    );
  }

  return (
    <TabScreen {...header}>
      <StaleNotice queries={[summary, transactions, pockets]} />
      <Balance balance={balance} reserved={reserved} pockets={pockets.data} />
      <View style={styles.month}>
        <MonthPicker month={month} onChange={setMonth} />
        <MonthTotals income={income} expense={expense} />
      </View>
      <SalarySection month={month} />
      {transactions.data.length === 0 ? (
        <EmptyState
          title="Sin movimientos este mes"
          detail="Cuando registres un ingreso o un gasto, verás aquí el resumen."
        />
      ) : (
        <>
          {expensesByCategory.length > 0 && (
            <Section title="En qué gastaste">
              <CategoryBreakdown categories={expensesByCategory} total={expense} />
            </Section>
          )}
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
        </>
      )}
    </TabScreen>
  );
}

function ProfileButton() {
  const navigation = useAppNavigation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Perfil"
      onPress={() => navigation.navigate('Profile')}
      style={({ pressed }) => [styles.profile, pressed && styles.pressed]}
    >
      <Icon icon={IconUserCircle} size={26} color="textSecondary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  profile: {
    width: 48,
    height: 48,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.5 },
  month: { gap: 4 },
});
