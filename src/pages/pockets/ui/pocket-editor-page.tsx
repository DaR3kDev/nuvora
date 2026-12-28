import { NoAccounts, usableAccounts, useAccounts } from '~/entities/account';
import { usePocket } from '~/entities/pocket';
import { PocketForm } from '~/features/save-pocket';
import { type ScreenProps, savedId } from '~/shared/navigation';
import { FormScreen, Loaded, LoadQueries } from '~/shared/ui';

export function PocketEditorPage({ route, navigation }: ScreenProps<'PocketEditor'>) {
  const { params } = route;
  const id = savedId(params.id);
  const pocket = usePocket(id);
  const accounts = useAccounts();

  function content() {
    if (!accounts.data || (id && !pocket.data)) {
      return <LoadQueries shape="form" queries={[id !== null && pocket, accounts]} />;
    }
    // A credit card holds debt, not money that can be set aside.
    const options = usableAccounts(accounts.data, pocket.data?.accountId).filter(
      ({ type }) => type !== 'card',
    );
    if (options.length === 0) {
      return (
        <Loaded>
          <NoAccounts detail="Las cajitas apartan dinero de una cuenta de efectivo, banco o ahorros." />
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
