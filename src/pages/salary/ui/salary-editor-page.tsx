import { Stack } from 'expo-router';

import { useCategories } from '~/entities/category';
import { usePockets } from '~/entities/pocket';
import { useSalaryMonth } from '~/entities/salary-plan';
import { useSummary } from '~/entities/summary';
import { SalaryPlanForm } from '~/features/save-salary-plan';
import { currentMonth, useClose } from '~/shared/lib';
import { FormScreen, LoadStatus } from '~/shared/ui';

export function SalaryEditorPage() {
  const month = currentMonth();
  const salary = useSalaryMonth(month);
  const summary = useSummary(month);
  const categories = useCategories();
  const pockets = usePockets();
  const queries = [salary, summary, categories, pockets];
  const close = useClose('/salary');

  return (
    <FormScreen>
      <Stack.Screen options={{ title: 'Repartir el salario' }} />
      {!salary.data || !summary.data || !categories.data || !pockets.data ? (
        <LoadStatus
          error={queries.find(({ error }) => error)?.error?.message}
          onRetry={() => {
            for (const query of queries) query.refetch();
          }}
        />
      ) : (
        <SalaryPlanForm
          plan={salary.data.plan}
          income={summary.data.income}
          categories={categories.data.filter(({ type }) => type === 'expense')}
          pockets={pockets.data}
          onDone={close}
        />
      )}
    </FormScreen>
  );
}
