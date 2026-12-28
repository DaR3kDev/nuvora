import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import * as z from 'zod';
import { type Budget, budgetSchema, deleteBudget, saveBudget } from '~/entities/budget';
import { type Category, categoryOptions } from '~/entities/category';
import { type History, useHistory } from '~/entities/history';
import { useCurrentMonth } from '~/entities/session';
import { shiftMonth, useMoney } from '~/shared/lib';
import { FormActions, FormChoices, FormMoneyField, Text } from '~/shared/ui';

type Props = {
  budget?: Budget;
  /** The ones a new budget can be for. */
  categories: Category[];
  onDone: () => void;
};

const formSchema = budgetSchema.extend({
  categoryId: z.string().min(1, 'Elige una categoría.'),
});

/** Months that count for the average. */
const RECENT = 3;

/** What the category takes in a usual month, or 0. The months before using Nuvora do not count. */
function usualSpending({ months, categories }: History, categoryId: string) {
  const totals = categories.find(({ id }) => id === categoryId)?.totals;
  const used = months.flatMap(({ income, expense }, index) =>
    income > 0 || expense > 0 ? [index] : [],
  );
  const recent = used.slice(-RECENT);
  if (!totals || recent.length === 0) return 0;
  return Math.round(recent.reduce((sum, index) => sum + totals[index], 0) / recent.length);
}

export function BudgetForm({ budget, categories, onDone }: Props) {
  const money = useMoney();
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { categoryId: budget?.id ?? '', limit: budget?.limit ?? 0 },
  });
  const { control } = form;
  const categoryId = useWatch({ control, name: 'categoryId' });
  // The current month has not ended: it would lower the average.
  const history = useHistory(shiftMonth(useCurrentMonth(), -1)).data;
  const usual = history ? usualSpending(history, categoryId) : 0;
  const nameOf = (id: string) => budget?.name ?? categories.find((one) => one.id === id)?.name;

  return (
    <>
      {budget ? (
        <Text variant="heading" accessibilityRole="header">
          {budget.name}
        </Text>
      ) : (
        <FormChoices
          control={control}
          name="categoryId"
          label="Categoría"
          grid
          options={categoryOptions(categories)}
        />
      )}
      <FormMoneyField
        control={control}
        name="limit"
        label="Tope cada mes"
        hint={
          usual > 0
            ? `En los últimos meses gastaste cerca de ${money(usual)} al mes`
            : 'Nuvora te avisa al acercarte, pero no te impide gastar'
        }
        large
      />
      <FormActions
        form={form}
        onSave={({ categoryId: id, limit }) => saveBudget(id, { limit })}
        savedMessage={({ categoryId: id, limit }) => ({
          title: budget ? 'Presupuesto actualizado' : 'Presupuesto creado',
          detail: `${money(limit)} al mes en ${nameOf(id)}`,
        })}
        deletion={
          budget && {
            title: `¿Quitar el presupuesto de «${budget.name}»?`,
            detail: 'La categoría y sus movimientos se quedan igual.',
            deleted: 'Presupuesto eliminado',
            run: () => deleteBudget(budget.id),
          }
        }
        onDone={onDone}
      />
    </>
  );
}
