import IconRepeat from '@tabler/icons-react-native/IconRepeat';
import IconSearch from '@tabler/icons-react-native/IconSearch';
import { useState } from 'react';
import { View } from 'react-native';

import { useTransactions } from '~/entities/transaction';
import { useTransfers } from '~/entities/transfer';
import { useMonth } from '~/features/select-month';
import { useAppNavigation } from '~/shared/navigation';
import {
  Choices,
  EmptyState,
  IconButton,
  Landscape,
  LoadQueries,
  MonthPicker,
  StaleNotice,
  useScreenSize,
} from '~/shared/ui';
import { WaitingList } from '~/widgets/outbox';
import { TransactionListScreen, withTransfers } from '~/widgets/transaction-list';

const filters = [
  { value: 'all', label: 'Todos' },
  { value: 'income', label: 'Ingresos' },
  { value: 'expense', label: 'Gastos' },
] as const;

const empty = {
  all: 'No hay movimientos este mes',
  income: 'No hay ingresos este mes',
  expense: 'No hay gastos este mes',
};

export function TransactionsPage() {
  const { month, setMonth } = useMonth();
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all');
  const transactions = useTransactions(month);
  const transfers = useTransfers(month);
  const { columns } = useScreenSize();
  const loaded = transactions.data && (filter !== 'all' || transfers.data);
  const visible =
    filter === 'all'
      ? withTransfers(transactions.data ?? [], transfers.data ?? [])
      : (transactions.data ?? []).filter(({ type }) => type === filter);

  const controls = (
    <View className="gap-2">
      <MonthPicker month={month} onChange={setMonth} />
      <Choices label="Mostrar" options={filters} value={filter} onChange={setFilter} segmented />
    </View>
  );

  return (
    <TransactionListScreen
      title="Movimientos"
      action={<Actions />}
      aside={columns && controls}
      transactions={loaded ? visible : []}
      view={`${filter} ${transactions.data?.[0]?.date.slice(0, 7) ?? month}`}
      pending={transactions.isPlaceholderData || transfers.isPlaceholderData}
    >
      <StaleNotice queries={[transactions, transfers]} />
      <WaitingList />
      {!columns && controls}
      {!loaded ? (
        <LoadQueries queries={[transactions, transfers]} />
      ) : (
        visible.length === 0 && (
          <EmptyState
            picture={<Landscape place="trail" />}
            title={empty[filter]}
            detail="Toca el botón + para registrar uno, o mira otro mes con las flechas."
          />
        )
      )}
    </TransactionListScreen>
  );
}

function Actions() {
  const navigation = useAppNavigation();
  return (
    <View className="-mr-3 flex-row">
      <IconButton
        label="Movimientos que se repiten"
        icon={IconRepeat}
        onPress={() => navigation.navigate('RecurringList')}
      />
      <IconButton
        label="Buscar movimientos"
        icon={IconSearch}
        onPress={() => navigation.navigate('Search')}
      />
    </View>
  );
}
