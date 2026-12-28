import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import type { Category } from '~/entities/category';
import type { Pocket } from '~/entities/pocket';
import {
  deleteSalaryPlan,
  MAX_PARTS,
  type SalaryPlan,
  salaryPlanSchema,
  salaryTemplates,
  saveSalaryPlan,
  splitSalary,
} from '~/entities/salary-plan';
import { parsePercent, sumPercents } from '~/shared/lib';
import {
  Button,
  Choices,
  convertedResolver,
  Field,
  FormActions,
  FormError,
  FormMoneyField,
  Glide,
  Text,
} from '~/shared/ui';
import { useParts } from '../model/use-parts';
import { fromPlan, fromTemplate, type PlanValues, toPlan } from '../model/values';
import { PartFields } from './part-fields';
import { PartSummary, SharedSoFar } from './part-summary';

type Props = {
  plan: SalaryPlan | null;
  /** Income registered this month. Used for the amounts when there is no fixed salary. */
  income: number;
  /** Expense categories only. */
  categories: Category[];
  pockets: Pocket[];
  onDone: () => void;
};

const resolver = convertedResolver(salaryPlanSchema, toPlan);

const templateOptions = salaryTemplates.map(({ name }) => ({ value: name, label: name }));

export function SalaryPlanForm({ plan, income, categories, pockets, onDone }: Props) {
  const [template, setTemplate] = useState(salaryTemplates[0].name);
  // Kept in state because the parts of a template get new ids each time.
  const [initial] = useState<PlanValues>(() =>
    plan ? fromPlan(plan) : { salary: 0, parts: fromTemplate(salaryTemplates[0], categories) },
  );
  const form = useForm<PlanValues, unknown, SalaryPlan>({
    resolver,
    defaultValues: initial,
  });
  const { control, formState } = form;
  const { fields, openId, setOpenId, add, remove, replaceAll, toggleCategory } = useParts(form);
  const [salary, parts] = useWatch({ control, name: ['salary', 'parts'] });

  const percents = parts.map(({ percent }) => {
    const value = parsePercent(percent);
    return value > 0 && value <= 100 ? value : 0;
  });
  const shared = sumPercents(percents);
  const total = salary || income;
  const amounts = splitSalary(total, percents);
  // Read from the schema: the form keeps the error of a list until it is sent again.
  const partsError =
    formState.isSubmitted &&
    salaryPlanSchema
      .safeParse(toPlan({ salary, parts }))
      .error?.issues.find(({ path }) => path.length === 1 && path[0] === 'parts')?.message;

  function choose(name: string) {
    const chosen = salaryTemplates.find((option) => option.name === name);
    if (!chosen) return;
    setTemplate(name);
    replaceAll(fromTemplate(chosen, categories));
  }

  return (
    <>
      <FormMoneyField
        control={control}
        name="salary"
        label="Salario al mes (opcional)"
        hint="Si lo dejas vacío, se reparten los ingresos que registres cada mes."
        large
      />
      {!plan && (
        <Field label="Empezar con" hint="Luego cambias los nombres, agregas o quitas partes.">
          <Choices
            label="Empezar con"
            options={templateOptions}
            value={template}
            onChange={choose}
          />
        </Field>
      )}
      <View style={styles.parts}>
        <Text variant="heading" accessibilityRole="header">
          Tus partes cada mes
        </Text>
        {fields.map(({ key, id }, index) => {
          const part = parts[index];
          if (!part) return null;
          // A part with a mistake opens by itself, so the message can be read.
          const open = openId === id || Boolean(formState.errors.parts?.[index]);
          return (
            <Glide key={key}>
              <View className="gap-4">
                <PartSummary
                  part={part}
                  percent={percents[index]}
                  amount={total > 0 ? amounts[index] : null}
                  open={open}
                  onPress={() => setOpenId(open ? null : id)}
                />
                {open && (
                  <PartFields
                    control={control}
                    index={index}
                    categories={categories}
                    pockets={pockets}
                    amount={total > 0 ? amounts[index] : null}
                    onToggleCategory={(category) => toggleCategory(index, category)}
                    onRemove={() => remove(index)}
                  />
                )}
              </View>
            </Glide>
          );
        })}
        {fields.length < MAX_PARTS && (
          <Glide>
            <Button label="Agregar otra parte" variant="secondary" onPress={add} />
          </Glide>
        )}
        {partsError ? (
          <FormError message={partsError} />
        ) : (
          <SharedSoFar
            percent={shared}
            left={total > 0 ? total - amounts.reduce((sum, amount) => sum + amount, 0) : null}
          />
        )}
      </View>
      <FormActions
        form={form}
        onSave={saveSalaryPlan}
        savedMessage="Reparto guardado"
        deletion={
          plan
            ? {
                title: '¿Eliminar el reparto?',
                detail: 'Se borran sus partes. Tus movimientos y cajitas se quedan igual.',
                deleted: 'Reparto eliminado',
                run: deleteSalaryPlan,
              }
            : undefined
        }
        onDone={onDone}
      />
    </>
  );
}

const styles = StyleSheet.create({
  parts: { gap: 12 },
});
