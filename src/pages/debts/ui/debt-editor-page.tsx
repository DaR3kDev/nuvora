import { usableAccounts, useAccounts } from '~/entities/account';
import { useDebts } from '~/entities/debt';
import { DebtForm } from '~/features/save-debt';
import type { ScreenProps } from '~/shared/navigation';
import { EmptyState, FormScreen, Loaded, LoadQueries } from '~/shared/ui';

export function DebtEditorPage({ route, navigation }: ScreenProps<'DebtEditor'>) {
  const { id, kind } = route.params;
  const debts = useDebts(id !== 'new');
  const accounts = useAccounts();
  const debt = debts.data?.find((one) => one.id === id);

  function content() {
    if (!accounts.data || (id !== 'new' && !debts.data)) {
      return <LoadQueries shape="form" queries={[accounts, id !== 'new' && debts]} />;
    }
    if (id !== 'new' && !debt) {
      return <EmptyState title="Esa deuda ya no existe" detail="Vuelve a la lista de deudas." />;
    }
    return (
      <Loaded>
        <DebtForm
          debt={debt}
          initialKind={kind === 'lent' ? 'lent' : 'owe'}
          accounts={usableAccounts(accounts.data, debt?.accountId)}
          onDone={navigation.goBack}
          onDeleted={() => navigation.popTo('Debts')}
        />
      </Loaded>
    );
  }

  return <FormScreen>{content()}</FormScreen>;
}
