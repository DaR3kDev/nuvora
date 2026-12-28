import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm, useWatch } from 'react-hook-form';

import {
  type Category,
  CategorySymbol,
  categoryIconLabels,
  categoryIcons,
  categorySchema,
  deleteCategory,
  saveCategory,
} from '~/entities/category';
import { useSalaryMonth } from '~/entities/salary-plan';
import { currentMonth, useRecordId } from '~/shared/lib';
import { Choices, Field, FormActions, FormChoices, FormTextField } from '~/shared/ui';

type Props = { category?: Category; onDone: () => void };

const typeOptions = [
  { value: 'expense', label: 'Gasto' },
  { value: 'income', label: 'Ingreso' },
] as const;

/** Stands for `null`, which cannot be an option. */
const NO_PART = '';

const iconOptions = categoryIcons.map((value) => ({
  value,
  label: categoryIconLabels[value],
  icon: <CategorySymbol icon={value} />,
}));

export function CategoryForm({ category, onDone }: Props) {
  const id = useRecordId(category?.id);
  const form = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      type: category?.type ?? 'expense',
      icon: category?.icon ?? 'other',
      salaryPartId: category?.salaryPartId ?? null,
    },
  });
  const { control } = form;
  const type = useWatch({ control, name: 'type' });
  const { field: part } = useController({ control, name: 'salaryPartId' });
  const plan = useSalaryMonth(currentMonth()).data?.plan;

  return (
    <>
      <FormTextField
        control={control}
        name="name"
        label="Nombre"
        placeholder="Ej. Mascotas"
        maxLength={40}
        autoFocus={!category}
      />
      <FormChoices control={control} name="type" label="Tipo" options={typeOptions} />
      {type === 'expense' && plan && (
        <Field
          label="Parte del salario"
          hint="De dónde salen estos gastos en el reparto de tu salario."
        >
          <Choices
            label="Parte del salario"
            options={[
              { value: NO_PART, label: 'Ninguna' },
              ...plan.parts.map(({ id: value, name }) => ({ value, label: name })),
            ]}
            value={part.value ?? NO_PART}
            onChange={(value) => part.onChange(value === NO_PART ? null : value)}
          />
        </Field>
      )}
      <FormChoices control={control} name="icon" label="Icono" options={iconOptions} iconsOnly />
      <FormActions
        form={form}
        onSave={(input) => saveCategory(id, !category, input)}
        savedMessage={({ name }) => ({
          title: category ? 'Categoría actualizada' : 'Categoría creada',
          detail: name,
        })}
        deletion={
          category && {
            title: `¿Eliminar «${category.name}»?`,
            deleted: 'Categoría eliminada',
            run: () => deleteCategory(id),
          }
        }
        onDone={onDone}
      />
    </>
  );
}
