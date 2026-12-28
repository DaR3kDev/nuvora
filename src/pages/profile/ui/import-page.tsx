import { NoAccounts, usableAccounts, useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { ImportForm } from '~/features/import-movements';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen, Loaded, LoadQueries, Text } from '~/shared/ui';

export function ImportPage({ navigation }: ScreenProps<'ImportData'>) {
  const accounts = useAccounts();
  const categories = useCategories();

  if (!accounts.data || !categories.data) {
    return (
      <FormScreen>
        <LoadQueries shape="form" queries={[accounts, categories]} />
      </FormScreen>
    );
  }
  const usable = usableAccounts(accounts.data);
  return (
    <FormScreen>
      <Loaded>
        {usable.length === 0 ? (
          <NoAccounts />
        ) : (
          <>
            <Text color="textSecondary">
              Trae tus gastos e ingresos desde un archivo CSV de tu banco, de Excel o de otra app.
              Antes de guardar verás cómo quedan.
            </Text>
            <ImportForm accounts={usable} categories={categories.data} onDone={navigation.goBack} />
          </>
        )}
      </Loaded>
    </FormScreen>
  );
}
