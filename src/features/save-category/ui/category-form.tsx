import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import { useController, useForm, useWatch } from 'react-hook-form';

import {
  type Category,
  CategorySymbol,
  categoryIconLabel,
  categoryIcons,
  categorySchema,
  deleteCategory,
  movementTypeOptions,
  saveCategory,
  suggestIcon,
} from '~/entities/category';
import { useSalaryMonth } from '~/entities/salary-plan';
import { useCurrentMonth } from '~/entities/session';
import { useRecordId } from '~/shared/lib';
import {
  Choices,
  Field,
  FormActions,
  FormChoices,
  FormTextField,
  IconChoices,
  toOptions,
} from '~/shared/ui';

type Props = { category?: Category; onDone: () => void };

/** Stands for `null`, which cannot be an option. */
const NO_PART = '';

const iconOptions = categoryIcons.map((value) => ({
  value,
  label: categoryIconLabel(value),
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
  const [type, name] = useWatch({ control, name: ['type', 'name'] });
  const { field: icon } = useController({ control, name: 'icon' });
  // The name of a new one brings its icon, until the person picks another.
  const picked = useRef(category !== undefined);
  const { setValue } = form;
  useEffect(() => {
    if (!picked.current) setValue('icon', suggestIcon(name) ?? 'other');
  }, [name, setValue]);
  const { field: part } = useController({ control, name: 'salaryPartId' });
  const plan = useSalaryMonth(useCurrentMonth()).data?.plan;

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
      <FormChoices control={control} name="type" label="Tipo" options={movementTypeOptions} />
      {type === 'expense' && plan && (
        <Field
          label="Parte del salario"
          hint="De dónde salen estos gastos en el reparto de tu salario."
        >
          <Choices
            label="Parte del salario"
            options={[{ value: NO_PART, label: 'Ninguna' }, ...toOptions(plan.parts)]}
            value={part.value ?? NO_PART}
            onChange={(value) => part.onChange(value === NO_PART ? null : value)}
          />
        </Field>
      )}
      <Field label="Icono">
        <IconChoices
          label="Icono"
          options={iconOptions}
          value={icon.value}
          onChange={(value) => {
            picked.current = true;
            icon.onChange(value);
          }}
        />
      </Field>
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
