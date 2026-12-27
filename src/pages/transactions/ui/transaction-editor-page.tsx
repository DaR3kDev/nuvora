import { useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { useTransaction } from '~/entities/transaction';
import { TransactionForm } from '~/features/save-transaction';
import type { ScreenProps } from '~/shared/navigation';
import { Button, EmptyState, FormScreen, Loaded, LoadStatus } from '~/shared/ui';

export function TransactionEditorPage({ route, navigation }: ScreenProps<'Transaction'>) {
  const { params } = route;
  // Chosen by the shortcuts on the home screen.
  const initialType = params.type === 'income' ? 'income' : 'expense';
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
      <Loaded
        // Another shortcut can arrive while the form is open.
        key={initialType}
      >
        <TransactionForm
          initialType={initialType}
          transaction={transaction.data}
          accounts={accounts.data}
          categories={categories.data}
          onDone={navigation.goBack}
        />
      </Loaded>
    );
  }

  return <FormScreen>{content()}</FormScreen>;
}
