import { useBudgets } from '~/entities/budget';
import { useCategories } from '~/entities/category';
import { useCurrentMonth } from '~/entities/session';
import { BudgetForm } from '~/features/save-budget';
import { type ScreenProps, savedId } from '~/shared/navigation';
import { EmptyState, FormScreen, Loaded, LoadQueries } from '~/shared/ui';

export function BudgetEditorPage({ route, navigation }: ScreenProps<'Budget'>) {
  const id = savedId(route.params.id);
  const budgets = useBudgets(useCurrentMonth());
  const categories = useCategories();
  const budget = budgets.data?.find((one) => one.id === id);

  if (!budgets.data || !categories.data) {
    return (
      <FormScreen>
        <LoadQueries shape="form" queries={[budgets, categories]} />
      </FormScreen>
    );
  }
  const taken = new Set(budgets.data.map((one) => one.id));
  const free = categories.data.filter((one) => one.type === 'expense' && !taken.has(one.id));
  return (
    <FormScreen>
      <Loaded>
        {id && !budget ? (
          <EmptyState
            title="Ese presupuesto ya no existe"
            detail="Puedes crear otro para la misma categoría."
          />
        ) : !budget && free.length === 0 ? (
          <EmptyState
            title="No quedan categorías libres"
            detail="Todas tus categorías de gastos ya tienen presupuesto."
            action={{
              label: 'Crear categoría',
              onPress: () => navigation.navigate('Category', { id: 'new' }),
            }}
          />
        ) : (
          <BudgetForm budget={budget} categories={free} onDone={navigation.goBack} />
        )}
      </Loaded>
    </FormScreen>
  );
}
