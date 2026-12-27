import { useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { useRecurring } from '~/entities/recurring';
import { RecurringForm } from '~/features/save-recurring';
import type { ScreenProps } from '~/shared/navigation';
import { Button, EmptyState, FormScreen, Loaded, LoadStatus } from '~/shared/ui';

export function RecurringEditorPage({ route, navigation }: ScreenProps<'Recurring'>) {
  const id = route.params.id === 'new' ? null : route.params.id;
  const recurring = useRecurring(id);
  const accounts = useAccounts();
  const categories = useCategories();

  if (!accounts.data || !categories.data || (id && !recurring.data)) {
    return (
      <FormScreen>
        <LoadStatus
          error={(recurring.error ?? accounts.error ?? categories.error)?.message}
          onRetry={() => {
            if (id) recurring.refetch();
            accounts.refetch();
            categories.refetch();
          }}
        />
      </FormScreen>
    );
  }
  return (
    <FormScreen>
      <Loaded>
        {accounts.data.length === 0 ? (
          <>
            <EmptyState
              title="Primero crea una cuenta"
              detail="Cada movimiento entra o sale de una cuenta."
            />
            <Button
              label="Crear cuenta"
              onPress={() => navigation.navigate('Account', { id: 'new' })}
            />
          </>
        ) : (
          <RecurringForm
            recurring={recurring.data}
            accounts={accounts.data}
            categories={categories.data}
            onDone={navigation.goBack}
          />
        )}
      </Loaded>
    </FormScreen>
  );
}
