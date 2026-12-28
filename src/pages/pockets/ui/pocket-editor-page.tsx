import { useAccounts } from '~/entities/account';
import { usePocket } from '~/entities/pocket';
import { PocketForm } from '~/features/save-pocket';
import type { ScreenProps } from '~/shared/navigation';
import { Button, EmptyState, FormScreen, Loaded, LoadStatus } from '~/shared/ui';

export function PocketEditorPage({ route, navigation }: ScreenProps<'PocketEditor'>) {
  const { params } = route;
  const id = params.id === 'new' ? null : params.id;
  const pocket = usePocket(id);
  const accounts = useAccounts();

  function content() {
    if (!accounts.data || (id && !pocket.data)) {
      return (
        <LoadStatus
          error={(pocket.error ?? accounts.error)?.message}
          onRetry={() => {
            if (id) pocket.refetch();
            accounts.refetch();
          }}
        />
      );
    }
    // A credit card holds debt, not money that can be set aside.
    const options = accounts.data.filter(({ type }) => type !== 'card');
    if (options.length === 0) {
      return (
        <Loaded>
          <EmptyState
            title="Primero crea una cuenta"
            detail="Las cajitas apartan dinero de una cuenta de efectivo, banco o ahorros."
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
        <PocketForm
          pocket={pocket.data}
          accounts={options}
          // A new one is empty: the next thing to do is to put money in it.
          onDone={(saved) =>
            id ? navigation.goBack() : navigation.replace('Pocket', { id: saved })
          }
        />
      </Loaded>
    );
  }

  return <FormScreen>{content()}</FormScreen>;
}
