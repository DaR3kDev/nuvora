import { router, Stack, useLocalSearchParams } from 'expo-router';

import { useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { useTransaction } from '~/entities/transaction';
import { TransactionForm } from '~/features/save-transaction';
import { useClose } from '~/shared/lib';
import { Button, EmptyState, FormScreen, LoadStatus } from '~/shared/ui';

export function TransactionEditorPage() {
  const params = useLocalSearchParams<{ id: string; type?: string }>();
  // Chosen by the shortcuts on the home screen.
  const initialType = params.type === 'income' ? 'income' : 'expense';
  const id = params.id === 'new' ? null : params.id;
  const transaction = useTransaction(id);
  const accounts = useAccounts();
  const categories = useCategories();
  const close = useClose('/transactions');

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
        <>
          <EmptyState
            title="Primero crea una cuenta"
            detail="Cada movimiento entra o sale de una cuenta."
          />
          <Button
            label="Crear cuenta"
            onPress={() => router.push({ pathname: '/account/[id]', params: { id: 'new' } })}
          />
        </>
      );
    }
    return (
      <TransactionForm
        // Another shortcut can arrive while the form is open.
        key={initialType}
        initialType={initialType}
        transaction={transaction.data}
        accounts={accounts.data}
        categories={categories.data}
        onDone={close}
      />
    );
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: id ? 'Editar movimiento' : 'Nuevo movimiento' }} />
      {content()}
    </FormScreen>
  );
}
