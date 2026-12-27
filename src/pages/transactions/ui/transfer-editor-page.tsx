import { useAccounts } from '~/entities/account';
import { useTransfer } from '~/entities/transfer';
import { TransferForm } from '~/features/save-transfer';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen, Loaded, LoadStatus } from '~/shared/ui';

export function TransferEditorPage({ route, navigation }: ScreenProps<'Transfer'>) {
  const transfer = useTransfer(route.params.id);
  const accounts = useAccounts();
  return (
    <FormScreen>
      {!transfer.data || !accounts.data ? (
        <LoadStatus
          error={(transfer.error ?? accounts.error)?.message}
          onRetry={() => {
            transfer.refetch();
            accounts.refetch();
          }}
        />
      ) : (
        <Loaded>
          <TransferForm
            transfer={transfer.data}
            accounts={accounts.data}
            onDone={navigation.goBack}
          />
        </Loaded>
      )}
    </FormScreen>
  );
}
