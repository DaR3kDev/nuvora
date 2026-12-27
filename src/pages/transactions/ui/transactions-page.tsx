import { useState } from 'react';
import { View } from 'react-native';

import { useTransactions } from '~/entities/transaction';
import { useMonthStore } from '~/features/select-month';
import { Choices, EmptyState, LoadStatus, MonthPicker, StaleNotice, TabScreen } from '~/shared/ui';
import { TransactionList } from '~/widgets/transaction-list';

const filters = [
  { value: 'all', label: 'Todos' },
  { value: 'income', label: 'Ingresos' },
  { value: 'expense', label: 'Gastos' },
] as const;

export function TransactionsPage() {
  const { month, setMonth } = useMonthStore();
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all');
  const transactions = useTransactions(month);
  const { data, error, refetch } = transactions;
  const visible = data?.filter(({ type }) => filter === 'all' || type === filter);

  return (
    <TabScreen title="Movimientos">
      <StaleNotice queries={[transactions]} />
      <View className="gap-2">
        <MonthPicker month={month} onChange={setMonth} />
        <Choices label="Mostrar" options={filters} value={filter} onChange={setFilter} segmented />
      </View>
      {!visible ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No hay movimientos"
          detail="Prueba con otro mes o filtro, o registra uno con el botón +."
        />
      ) : (
        <TransactionList transactions={visible} />
      )}
    </TabScreen>
  );
}
