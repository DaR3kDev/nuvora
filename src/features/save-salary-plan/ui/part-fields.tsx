import { type Control, useController, useWatch } from 'react-hook-form';
import { StyleSheet } from 'react-native';

import type { Category } from '~/entities/category';
import type { Pocket } from '~/entities/pocket';
import type { SalaryPlan } from '~/entities/salary-plan';
import { formatMoney } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import {
  Appear,
  Button,
  Choices,
  Field,
  FormChoices,
  FormTextField,
  MultiChoices,
} from '~/shared/ui';

import type { PlanValues } from '../model/values';

type Props = {
  control: Control<PlanValues, unknown, SalaryPlan>;
  index: number;
  categories: Category[];
  pockets: Pocket[];
  /** Pesos a month its percentage stands for. `null` while there is no salary to share out. */
  amount: number | null;
  /** Turns a category on or off here, taking it from the part that had it. */
  onToggleCategory: (id: string) => void;
  onRemove: () => void;
};

const kindOptions = [
  { value: 'spend', label: 'Para gastar' },
  { value: 'save', label: 'Para ahorrar' },
] as const;

/** Stands for `null`, which cannot be an option. */
const OTHER_POCKETS = '';

/** Everything that can be changed in one part of the plan. */
export function PartFields({
  control,
  index,
  categories,
  pockets,
  amount,
  onToggleCategory,
  onRemove,
}: Props) {
  const parts = useWatch({ control, name: 'parts' });
  const { field: pocket } = useController({ control, name: `parts.${index}.pocketId` });
  const part = parts[index];
  if (!part) return null;

  const saves = part.kind === 'save';
  const open = parts.filter(({ kind, pocketId }) => kind === 'save' && pocketId === null);
  const taken = parts.flatMap(({ id, kind, pocketId }) =>
    id !== part.id && kind === 'save' ? (pocketId ?? []) : [],
  );
  const free = pockets.filter(
    ({ id, status }) => id === part.pocketId || (status !== 'archived' && !taken.includes(id)),
  );

  return (
    <Appear style={styles.fields}>
      <FormTextField
        control={control}
        name={`parts.${index}.name`}
        label="Nombre"
        placeholder="Ej. Moto"
        maxLength={30}
        autoFocus={part.name === ''}
      />
      <FormTextField
        control={control}
        name={`parts.${index}.percent`}
        label="Porcentaje del salario"
        hint={
          amount === null
            ? 'Escribe arriba tu salario para ver cuánto es al mes.'
            : `${saves ? 'Debes aportar' : 'Puedes gastar'} ${formatMoney(amount)} cada mes.`
        }
        placeholder="Ej. 12,5"
        keyboardType="decimal-pad"
        maxLength={5}
      />
      <FormChoices
        control={control}
        name={`parts.${index}.kind`}
        label="Para qué es"
        segmented
        hint={saves ? 'Nuvora te dice cuánto te falta.' : 'Nuvora te avisa si te pasas.'}
        options={kindOptions}
      />
      {saves && (
        <Field
          label="Cajita"
          hint={
            pockets.length === 0
              ? 'Crea una cajita y pasa el dinero a ella: así se llena esta parte.'
              : part.pocketId === null && open.length > 1
                ? 'Hay otra parte de ahorro sin cajita. Elige una para saber cuál se llena.'
                : 'Lo que pases a la cajita llena esta parte.'
          }
        >
          {pockets.length > 0 && (
            <Choices
              label="Cajita"
              options={[
                { value: OTHER_POCKETS, label: 'Las que no estén en otra parte' },
                ...free.map(({ id, name }) => ({ value: id, label: name })),
              ]}
              value={pocket.value ?? OTHER_POCKETS}
              onChange={(value) => pocket.onChange(value === OTHER_POCKETS ? null : value)}
            />
          )}
        </Field>
      )}
      {categories.length > 0 && (
        <Field
          label="Gastos que cuentan aquí (opcional)"
          hint="Cada categoría va en una sola parte. Si estaba en otra, pasa a esta."
        >
          <MultiChoices
            label="Gastos que cuentan aquí"
            options={categories.map(({ id, name }) => ({ value: id, label: name }))}
            values={part.categoryIds}
            onToggle={onToggleCategory}
          />
        </Field>
      )}
      <Button label="Quitar esta parte" variant="danger" onPress={onRemove} />
    </Appear>
  );
}

const styles = StyleSheet.create({
  fields: { gap: Spacing.four },
});
