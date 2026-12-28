import { useState } from 'react';
import { NoAccounts, usableAccounts, useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { useTransaction } from '~/entities/transaction';
import { TransactionForm } from '~/features/save-transaction';
import { TransferForm } from '~/features/save-transfer';
import { type ScreenProps, savedId } from '~/shared/navigation';
import { usePreferences } from '~/shared/preferences';
import { FormScreen, Loaded, LoadQueries } from '~/shared/ui';

export function TransactionEditorPage({ route, navigation }: ScreenProps<'Transaction'>) {
  const { params } = route;
  // Chosen by the shortcuts on the home screen.
  const asked = params.type === 'income' || params.type === 'transfer' ? params.type : 'expense';
  const [written, setWritten] = useState({
    asked,
    type: asked,
    amount: /^\d{1,12}$/.test(params.amount ?? '') ? Number(params.amount) : 0,
  });
  // Another shortcut can arrive while the form is open.
  if (written.asked !== asked) setWritten({ asked, type: asked, amount: 0 });
  const { type, amount } = written;
  /** How many were written one after another. */
  const [round, setRound] = useState(0);
  // One that came with its amount or its account was for that alone.
  const single = params.id !== 'new' || Boolean(params.amount || params.to);
  const finish = () => {
    if (single || !usePreferences.getState().keepAdding) return navigation.goBack();
    setWritten({ asked, type, amount: 0 });
    setRound(round + 1);
  };
  const id = savedId(params.id);
  const transaction = useTransaction(id);
  const accounts = useAccounts();
  const categories = useCategories();

  function content() {
    if (!accounts.data || !categories.data || (id && !transaction.data)) {
      return (
        <LoadQueries shape="form" queries={[id !== null && transaction, accounts, categories]} />
      );
    }
    const usable = usableAccounts(accounts.data, transaction.data?.accountId);
    if (usable.length === 0) {
      return (
        <Loaded>
          <NoAccounts />
        </Loaded>
      );
    }
    return (
      <Loaded>
        {!id && type === 'transfer' && usable.length > 1 ? (
          <TransferForm
            initialAmount={amount}
            initialTo={usable.some((one) => one.id === params.to) ? params.to : undefined}
            accounts={usable}
            onOtherType={(next, value) => setWritten({ asked, type: next, amount: value })}
            onDone={finish}
          />
        ) : (
          <TransactionForm
            key={asked}
            initialType={type === 'income' ? 'income' : 'expense'}
            initialAmount={amount}
            transaction={transaction.data}
            accounts={usable}
            categories={categories.data}
            onTransfer={
              !id && usable.length > 1
                ? (value) => setWritten({ asked, type: 'transfer', amount: value })
                : undefined
            }
            onDone={finish}
          />
        )}
      </Loaded>
    );
  }

  return <FormScreen key={round}>{content()}</FormScreen>;
}
