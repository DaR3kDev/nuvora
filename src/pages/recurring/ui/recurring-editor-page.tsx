import { NoAccounts, usableAccounts, useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { useRecurring } from '~/entities/recurring';
import { RecurringForm } from '~/features/save-recurring';
import { type ScreenProps, savedId } from '~/shared/navigation';
import { FormScreen, Loaded, LoadQueries } from '~/shared/ui';

export function RecurringEditorPage({ route, navigation }: ScreenProps<'Recurring'>) {
  const id = savedId(route.params.id);
  const recurring = useRecurring(id);
  const accounts = useAccounts();
  const categories = useCategories();

  if (!accounts.data || !categories.data || (id && !recurring.data)) {
    return (
      <FormScreen>
        <LoadQueries shape="form" queries={[id !== null && recurring, accounts, categories]} />
      </FormScreen>
    );
  }
  const usable = usableAccounts(accounts.data, recurring.data?.accountId);
  return (
    <FormScreen>
      <Loaded>
        {usable.length === 0 ? (
          <NoAccounts />
        ) : (
          <RecurringForm
            recurring={recurring.data}
            accounts={usable}
            categories={categories.data}
            onDone={navigation.goBack}
          />
        )}
      </Loaded>
    </FormScreen>
  );
}
