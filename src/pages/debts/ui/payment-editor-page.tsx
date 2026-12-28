import { usableAccounts, useAccounts } from '~/entities/account';
import { useDebts } from '~/entities/debt';
import { PaymentForm } from '~/features/save-debt';
import type { ScreenProps } from '~/shared/navigation';
import { EmptyState, FormScreen, Loaded, LoadQueries } from '~/shared/ui';

export function PaymentEditorPage({ route, navigation }: ScreenProps<'DebtPayment'>) {
  const { id, debtId } = route.params;
  const debts = useDebts();
  const accounts = useAccounts();
  const debt = debts.data?.find((one) => one.id === debtId);
  const payment = debt?.payments.find((one) => one.id === id);

  function content() {
    if (!accounts.data || !debts.data) {
      return <LoadQueries shape="form" queries={[accounts, debts]} />;
    }
    if (!debt || (id !== 'new' && !payment)) {
      return <EmptyState title="Ese abono ya no existe" detail="Vuelve a la deuda." />;
    }
    return (
      <Loaded>
        <PaymentForm
          debt={debt}
          payment={payment}
          accounts={usableAccounts(accounts.data, payment?.accountId)}
          onDone={navigation.goBack}
        />
      </Loaded>
    );
  }

  return <FormScreen>{content()}</FormScreen>;
}
