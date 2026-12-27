import { Stack, useLocalSearchParams } from 'expo-router';

import { useAccount } from '~/entities/account';
import { AccountForm } from '~/features/save-account';
import { useClose } from '~/shared/lib';
import { FormScreen, LoadStatus } from '~/shared/ui';

export function AccountEditorPage() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id === 'new' ? null : params.id;
  const { data, error, refetch } = useAccount(id);
  const close = useClose('/accounts');

  return (
    <FormScreen>
      <Stack.Screen options={{ title: id ? 'Editar cuenta' : 'Nueva cuenta' }} />
      {id && !data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <AccountForm account={data} onDone={close} />
      )}
    </FormScreen>
  );
}
