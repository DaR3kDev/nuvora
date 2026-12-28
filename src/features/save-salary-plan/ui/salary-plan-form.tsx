import { zodResolver } from '@hookform/resolvers/zod';
import IconChevronDown from '@tabler/icons-react-native/IconChevronDown';
import IconChevronUp from '@tabler/icons-react-native/IconChevronUp';
import { useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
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
import { formatMoney, formatPercent, parsePercent, sumPercents } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import {
  Button,
  Choices,
  Field,
  FormActions,
  FormError,
  FormMoneyField,
  Glide,
  Icon,
  List,
  ListRow,
  Text,
} from '~/shared/ui';

import { fromPlan, fromTemplate, newPart, type PlanValues, toPlan } from '../model/values';
import { PartFields } from './part-fields';

type Props = {
  plan: SalaryPlan | null;
  /** Income registered this month. Used for the amounts when there is no fixed salary. */
  income: number;
  /** Expense categories only. */
  categories: Category[];
  pockets: Pocket[];
  onDone: () => void;
};

const resolver = zodResolver(salaryPlanSchema);

const templateOptions = salaryTemplates.map(({ name }) => ({ value: name, label: name }));

export function SalaryPlanForm({ plan, income, categories, pockets, onDone }: Props) {
  const [template, setTemplate] = useState(salaryTemplates[0].name);
  /** Id of the part being edited. The rest show only their summary. */
  const [openId, setOpenId] = useState<string | null>(null);
  // Kept in state because the parts of a template get new ids each time.
  const [initial] = useState<PlanValues>(() =>
    plan ? fromPlan(plan) : { salary: 0, parts: fromTemplate(salaryTemplates[0], categories) },
  );
  const form = useForm<PlanValues, unknown, SalaryPlan>({
    resolver: async (values, context, options) =>
      // biome-ignore lint/suspicious/noExplicitAny: the schema reads the converted values
      resolver(toPlan(values), context, options as any) as any,
    defaultValues: initial,
  });
  const { control, setValue, getValues, formState } = form;
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'parts',
    keyName: 'key',
  });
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

  function add() {
    const part = newPart();
    append(part, { shouldFocus: false });
    setOpenId(part.id);
  }

  function choose(name: string) {
    const chosen = salaryTemplates.find((option) => option.name === name);
    if (!chosen) return;
    setTemplate(name);
    setOpenId(null);
    replace(fromTemplate(chosen, categories));
    if (chosen.parts.length === 0) add();
  }

  function toggleCategory(index: number, id: string) {
    getValues('parts').forEach(({ categoryIds }, position) => {
      const has = categoryIds.includes(id);
      if (has) {
        setValue(
          `parts.${position}.categoryIds`,
          categoryIds.filter((other) => other !== id),
        );
      } else if (position === index) {
        setValue(`parts.${position}.categoryIds`, [...categoryIds, id]);
      }
    });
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
                <List>
                  <ListRow
                    title={part.name.trim() || 'Parte nueva'}
                    detail={`${formatPercent(percents[index])} % · ${part.kind === 'save' ? 'Para ahorrar' : 'Para gastar'}`}
                    trailing={
                      <View style={styles.trailing}>
                        {total > 0 && <Text variant="amount">{formatMoney(amounts[index])}</Text>}
                        <Icon
                          icon={open ? IconChevronUp : IconChevronDown}
                          size={20}
                          color="textSecondary"
                        />
                      </View>
                    }
                    onPress={() => setOpenId(open ? null : id)}
                  />
                </List>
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
          <Glide>
            <Text color={shared > 100 ? 'expense' : 'textSecondary'}>
              {shared > 100
                ? `Las partes suman ${formatPercent(shared)} %. Baja ${formatPercent(shared - 100)} % para poder guardar.`
                : shared === 100
                  ? 'Repartiste el 100 %'
                  : `Repartiste el ${formatPercent(shared)} %. Queda ${formatPercent(100 - shared)} % libre${total > 0 ? `: ${formatMoney(total - amounts.reduce((sum, amount) => sum + amount, 0))}` : ''}.`}
            </Text>
          </Glide>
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
  trailing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
