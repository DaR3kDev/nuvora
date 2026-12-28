import { useCategories } from '~/entities/category';
import { usePockets } from '~/entities/pocket';
import { useSalaryMonth } from '~/entities/salary-plan';
import { useCurrentMonth } from '~/entities/session';
import { useSummary } from '~/entities/summary';
import { SalaryPlanForm } from '~/features/save-salary-plan';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen, Loaded, LoadQueries } from '~/shared/ui';

export function SalaryEditorPage({ navigation }: ScreenProps<'SalaryEditor'>) {
  const month = useCurrentMonth();
  const salary = useSalaryMonth(month);
  const summary = useSummary(month);
  const categories = useCategories();
  const pockets = usePockets();

  return (
    <FormScreen>
      {!salary.data || !summary.data || !categories.data || !pockets.data ? (
        <LoadQueries shape="form" queries={[salary, summary, categories, pockets]} />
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
