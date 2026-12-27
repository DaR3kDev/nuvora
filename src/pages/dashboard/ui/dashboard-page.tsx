import IconUserCircle from '@tabler/icons-react-native/IconUserCircle';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { usePockets } from '~/entities/pocket';
import { useSummary } from '~/entities/summary';
import { useTransactions } from '~/entities/transaction';
import { useMonthStore } from '~/features/select-month';
import { formatMoney } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import {
  Button,
  Card,
  EmptyState,
  Icon,
  LoadStatus,
  Logo,
  MonthPicker,
  StaleNotice,
  TabScreen,
  Text,
} from '~/shared/ui';
import { TransactionList } from '~/widgets/transaction-list';

import { BalanceCard } from './balance-card';
import { CategoryBreakdown } from './category-breakdown';
import { SalaryCard } from './salary-card';

const RECENT_COUNT = 5;

export function DashboardPage() {
  const { month, setMonth } = useMonthStore();
  const summary = useSummary(month);
  const transactions = useTransactions(month);
  const pockets = usePockets();
  const error = summary.error ?? transactions.error;
  const header = { title: 'Nuvora', leading: <Logo size={28} />, action: <ProfileButton /> };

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
          onPress={() => router.push({ pathname: '/account/[id]', params: { id: 'new' } })}
        />
      </TabScreen>
    );
  }

  return (
    <TabScreen {...header}>
      <StaleNotice queries={[summary, transactions, pockets]} />
      <BalanceCard balance={balance} reserved={reserved} pockets={pockets.data} />
      <Card>
        <MonthPicker month={month} onChange={setMonth} />
        <Total label="Ingresos" amount={income} color="income" />
        <Total label="Gastos" amount={expense} color="expense" />
        <Total label="Diferencia" amount={income - expense} color="text" />
      </Card>
      <SalaryCard month={month} />
      {transactions.data.length === 0 ? (
        <EmptyState
          title="Sin movimientos este mes"
          detail="Cuando registres un ingreso o un gasto, verás aquí el resumen."
        />
      ) : (
        <>
          {expensesByCategory.length > 0 && (
            <View style={styles.section}>
              <Text variant="heading" accessibilityRole="header">
                En qué gastaste
              </Text>
              <Card>
                <CategoryBreakdown categories={expensesByCategory} total={expense} />
              </Card>
            </View>
          )}
          <View style={styles.section}>
            <Text variant="heading" accessibilityRole="header">
              Últimos movimientos
            </Text>
            <TransactionList transactions={transactions.data.slice(0, RECENT_COUNT)} />
            {transactions.data.length > RECENT_COUNT && (
              <Button
                label="Ver movimientos"
                variant="secondary"
                onPress={() => router.navigate('/transactions')}
              />
            )}
          </View>
        </>
      )}
    </TabScreen>
  );
}

function ProfileButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Perfil"
      onPress={() => router.push('/profile')}
      style={({ pressed }) => [styles.profile, pressed && styles.pressed]}
    >
      <Icon icon={IconUserCircle} size={28} />
    </Pressable>
  );
}

type TotalProps = { label: string; amount: number; color: 'income' | 'expense' | 'text' };

function Total({ label, amount, color }: TotalProps) {
  return (
    <View style={styles.total}>
      <Text color="textSecondary">{label}</Text>
      <Text variant="amount" color={color}>
        {formatMoney(amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  total: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
  profile: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.5 },
  section: { gap: 12 },
});
