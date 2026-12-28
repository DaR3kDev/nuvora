import { usableAccounts, useAccounts } from '~/entities/account';
import { useTransfer } from '~/entities/transfer';
import { TransferForm } from '~/features/save-transfer';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen, Loaded, LoadQueries } from '~/shared/ui';

export function TransferEditorPage({ route, navigation }: ScreenProps<'Transfer'>) {
  const transfer = useTransfer(route.params.id);
  const accounts = useAccounts();
  return (
    <FormScreen>
      {!transfer.data || !accounts.data ? (
        <LoadQueries shape="form" queries={[transfer, accounts]} />
      ) : (
        <Loaded>
          <TransferForm
            transfer={transfer.data}
            accounts={usableAccounts(
              accounts.data,
              transfer.data.fromAccountId,
              transfer.data.toAccountId,
            )}
            onDone={navigation.goBack}
          />
        </Loaded>
      )}
    </FormScreen>
  );
}
