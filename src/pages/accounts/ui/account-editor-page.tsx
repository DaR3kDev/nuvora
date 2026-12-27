import { useAccount } from '~/entities/account';
import { AccountForm } from '~/features/save-account';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen, Loaded, LoadStatus } from '~/shared/ui';

export function AccountEditorPage({ route, navigation }: ScreenProps<'Account'>) {
  const { params } = route;
  const id = params.id === 'new' ? null : params.id;
  const { data, error, refetch } = useAccount(id);

  return (
    <FormScreen>
      {id && !data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          <AccountForm account={data} onDone={navigation.goBack} />
        </Loaded>
      )}
    </FormScreen>
  );
}
