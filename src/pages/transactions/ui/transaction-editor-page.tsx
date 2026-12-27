import { useState } from 'react';

import { useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { useTransaction } from '~/entities/transaction';
import { TransactionForm } from '~/features/save-transaction';
import { TransferForm } from '~/features/save-transfer';
import type { ScreenProps } from '~/shared/navigation';
import { Button, EmptyState, FormScreen, Loaded, LoadStatus } from '~/shared/ui';

export function TransactionEditorPage({ route, navigation }: ScreenProps<'Transaction'>) {
  const { params } = route;
  // Chosen by the shortcuts on the home screen.
  const asked = params.type === 'income' || params.type === 'transfer' ? params.type : 'expense';
  const [written, setWritten] = useState({ asked, type: asked, amount: 0 });
  // Another shortcut can arrive while the form is open.
  if (written.asked !== asked) setWritten({ asked, type: asked, amount: 0 });
  const { type, amount } = written;
  const id = params.id === 'new' ? null : params.id;
  const transaction = useTransaction(id);
  const accounts = useAccounts();
  const categories = useCategories();

  function content() {
    if (!accounts.data || !categories.data || (id && !transaction.data)) {
      return (
        <LoadStatus
          error={(transaction.error ?? accounts.error ?? categories.error)?.message}
          onRetry={() => {
            if (id) transaction.refetch();
            accounts.refetch();
            categories.refetch();
          }}
        />
      );
    }
    if (accounts.data.length === 0) {
      return (
        <Loaded>
          <EmptyState
            title="Primero crea una cuenta"
            detail="Cada movimiento entra o sale de una cuenta."
          />
          <Button
            label="Crear cuenta"
            onPress={() => navigation.navigate('Account', { id: 'new' })}
          />
        </Loaded>
      );
    }
    return (
      <Loaded>
        {!id && type === 'transfer' && accounts.data.length > 1 ? (
          <TransferForm
            initialAmount={amount}
            accounts={accounts.data}
            onOtherType={(next, value) => setWritten({ asked, type: next, amount: value })}
            onDone={navigation.goBack}
          />
        ) : (
          <TransactionForm
            key={asked}
            initialType={type === 'income' ? 'income' : 'expense'}
            initialAmount={amount}
            transaction={transaction.data}
            accounts={accounts.data}
            categories={categories.data}
            onTransfer={
              !id && accounts.data.length > 1
                ? (value) => setWritten({ asked, type: 'transfer', amount: value })
                : undefined
            }
            onDone={navigation.goBack}
          />
        )}
      </Loaded>
    );
  }

  return <FormScreen>{content()}</FormScreen>;
}
