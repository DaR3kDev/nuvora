import { View } from 'react-native';

import { useAccounts, useCardStatus } from '~/entities/account';
import { debtEntries, useDebts } from '~/entities/debt';
import { useTransactions } from '~/entities/transaction';
import { useTransfers } from '~/entities/transfer';
import { useMonth } from '~/features/select-month';
import type { ScreenProps } from '~/shared/navigation';
import {
  Button,
  Columns,
  EmptyState,
  FormScreen,
  Loaded,
  LoadQueries,
  MonthPicker,
  Settling,
  StaleNotice,
  Text,
  useRecordHeader,
} from '~/shared/ui';
import { TransactionList, withTransfers } from '~/widgets/transaction-list';

import { AccountBalance } from './account-balance';
import { ArchiveAccount } from './archive-account';
import { DebtEntries } from './debt-entries';

export function AccountPage({ route, navigation }: ScreenProps<'AccountDetail'>) {
  const { id } = route.params;
  const { month, setMonth } = useMonth();
  const accounts = useAccounts();
  const transactions = useTransactions(month);
  const transfers = useTransfers(month);
  const debts = useDebts();
  const account = accounts.data?.find((one) => one.id === id);
  const toPay = useCardStatus(id, Boolean(account?.cutoffDay)).data?.status?.toPay ?? 0;

  useRecordHeader(navigation, {
    title: account?.name,
    editLabel: 'Editar cuenta',
    onEdit: () => navigation.navigate('Account', { id }),
  });

  const queries = [accounts, transactions, transfers, debts];
  if (!accounts.data || !transactions.data || !transfers.data || !debts.data) {
    return (
      <FormScreen>
        <LoadQueries queries={queries} />
      </FormScreen>
    );
  }
  if (!account) {
    return (
      <FormScreen>
        <EmptyState title="Esa cuenta ya no existe" detail="Vuelve a la lista de cuentas." />
      </FormScreen>
    );
  }

  const { type, archived } = account;
  const others = accounts.data.some((one) => one.id !== id && !one.archived);
  const movements = withTransfers(
    transactions.data.filter(({ accountId }) => accountId === id),
    transfers.data.filter(({ fromAccountId, toAccountId }) =>
      [fromAccountId, toAccountId].includes(id),
    ),
  );

  return (
    <FormScreen>
      <StaleNotice queries={queries} />
      <Loaded>
        <Columns
          main={
            <>
              <AccountBalance account={account} />
              {others && !archived && (
                <Button
                  label={type === 'card' ? 'Pagar tarjeta' : 'Transferir a esta cuenta'}
                  variant={type === 'card' ? undefined : 'secondary'}
                  onPress={() =>
                    navigation.navigate('Transaction', {
                      id: 'new',
                      type: 'transfer',
                      to: id,
                      ...(toPay > 0 && { amount: String(toPay) }),
                    })
                  }
                />
              )}
            </>
          }
          aside={
            <>
              <View className="gap-3">
                <MonthPicker month={month} onChange={setMonth} />
                <Settling pending={transactions.isPlaceholderData || transfers.isPlaceholderData}>
                  {movements.length > 0 ? (
                    <TransactionList transactions={movements} />
                  ) : (
                    <Text color="textSecondary">Sin movimientos en esta cuenta este mes.</Text>
                  )}
                </Settling>
              </View>
              <DebtEntries entries={debtEntries(debts.data, id, month)} />
            </>
          }
          end={<ArchiveAccount account={account} />}
        />
      </Loaded>
    </FormScreen>
  );
}
