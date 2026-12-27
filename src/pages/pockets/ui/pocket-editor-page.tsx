import { router, Stack, useLocalSearchParams } from 'expo-router';

import { useAccounts } from '~/entities/account';
import { usePocket } from '~/entities/pocket';
import { PocketForm } from '~/features/save-pocket';
import { useClose } from '~/shared/lib';
import { Button, EmptyState, FormScreen, LoadStatus } from '~/shared/ui';

export function PocketEditorPage() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id === 'new' ? null : params.id;
  const pocket = usePocket(id);
  const accounts = useAccounts();
  const close = useClose('/pockets');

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
        <>
          <EmptyState
            title="Primero crea una cuenta"
            detail="Las cajitas apartan dinero de una cuenta de efectivo, banco o ahorros."
          />
          <Button
            label="Crear cuenta"
            onPress={() => router.push({ pathname: '/account/[id]', params: { id: 'new' } })}
          />
        </>
      );
    }
    return <PocketForm pocket={pocket.data} accounts={options} onDone={close} />;
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: id ? 'Editar cajita' : 'Nueva cajita' }} />
      {content()}
    </FormScreen>
  );
}
