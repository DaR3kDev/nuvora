import { useCategories } from '~/entities/category';
import { usePockets } from '~/entities/pocket';
import { useSalaryMonth } from '~/entities/salary-plan';
import { useSummary } from '~/entities/summary';
import { SalaryPlanForm } from '~/features/save-salary-plan';
import { currentMonth } from '~/shared/lib';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen, Loaded, LoadStatus } from '~/shared/ui';

export function SalaryEditorPage({ navigation }: ScreenProps<'SalaryEditor'>) {
  const month = currentMonth();
  const salary = useSalaryMonth(month);
  const summary = useSummary(month);
  const categories = useCategories();
  const pockets = usePockets();
  const queries = [salary, summary, categories, pockets];

  return (
    <FormScreen>
      {!salary.data || !summary.data || !categories.data || !pockets.data ? (
        <LoadStatus
          error={queries.find(({ error }) => error)?.error?.message}
          onRetry={() => {
            for (const query of queries) query.refetch();
          }}
        />
      ) : (
        <Loaded>
          <SalaryPlanForm
            plan={salary.data.plan}
            income={summary.data.income}
            categories={categories.data.filter(({ type }) => type === 'expense')}
            pockets={pockets.data}
            onDone={navigation.goBack}
          />
        </Loaded>
      )}
    </FormScreen>
  );
}
