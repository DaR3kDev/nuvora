import IconUserCircle from '@tabler/icons-react-native/IconUserCircle';
import { StyleSheet, View } from 'react-native';

import { usePockets } from '~/entities/pocket';
import { useChosenSummary } from '~/entities/summary';
import { useTransactions } from '~/entities/transaction';
import { useMonth } from '~/features/select-month';
import { useAppNavigation } from '~/shared/navigation';
import {
  Button,
  EmptyState,
  IconButton,
  Loaded,
  LoadStatus,
  Logo,
  MonthPicker,
  Section,
  Settling,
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
  const summary = useChosenSummary(month);
  const transactions = useTransactions(month);
  const pockets = usePockets();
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
        <SalarySection month={month} />
        <Settling pending={pending} style={styles.details}>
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
        </Settling>
      </Loaded>
    </TabScreen>
  );
}

function ProfileButton() {
  const navigation = useAppNavigation();
  return (
    <View style={styles.profile}>
      <IconButton
        label="Perfil"
        icon={IconUserCircle}
        size={26}
        color="textSecondary"
        onPress={() => navigation.navigate('Profile')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // The icon, and not its round button, lines up with the edge.
  profile: { marginRight: -12 },
  month: { gap: 4 },
  details: { gap: 40 },
});
