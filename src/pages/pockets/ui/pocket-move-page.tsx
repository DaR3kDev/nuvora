import { Stack, useLocalSearchParams } from 'expo-router';

import { useAccounts } from '~/entities/account';
import { type PocketMovementType, usePockets } from '~/entities/pocket';
import { MoveForm } from '~/features/move-pocket-money';
import { useClose } from '~/shared/lib';
import { EmptyState, FormScreen, LoadStatus } from '~/shared/ui';

const titles: Record<PocketMovementType, string> = {
  deposit: 'Aportar',
  withdrawal: 'Retirar',
  transfer: 'Trasladar',
};

export function PocketMovePage() {
  const params = useLocalSearchParams<{ id: string; type?: string }>();
  const type = params.type === 'withdrawal' || params.type === 'transfer' ? params.type : 'deposit';
  const pockets = usePockets();
  const accounts = useAccounts();
  const close = useClose({ pathname: '/pocket/[id]', params: { id: params.id } });

  function content() {
    if (!pockets.data || !accounts.data) {
      return (
        <LoadStatus
          error={(pockets.error ?? accounts.error)?.message}
          onRetry={() => {
            pockets.refetch();
            accounts.refetch();
          }}
        />
      );
    }
    const pocket = pockets.data.find(({ id }) => id === params.id);
    const account = accounts.data.find(({ id }) => id === pocket?.accountId);
    if (!pocket || !account) {
      return <EmptyState title="Esa cajita ya no existe" detail="Vuelve a la lista de cajitas." />;
    }
    const targets = pockets.data.filter(
      ({ id, accountId, status }) =>
        id !== pocket.id &&
        accountId === pocket.accountId &&
        (status === 'active' || status === 'paused'),
    );
    if (type === 'transfer' && targets.length === 0) {
      return (
        <EmptyState
          title="No hay otra cajita en esta cuenta"
          detail={`Crea otra cajita en ${account.name} para trasladarle dinero.`}
        />
      );
    }
    return (
      <MoveForm
        type={type}
        pocket={pocket}
        available={account.balance - account.reserved}
        targets={targets}
        onDone={close}
      />
    );
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: titles[type] }} />
      {content()}
    </FormScreen>
  );
}
