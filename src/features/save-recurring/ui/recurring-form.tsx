import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm, useWatch } from 'react-hook-form';

import type { Account } from '~/entities/account';
import { type Category, categoryOptions, movementTypeOptions } from '~/entities/category';
import {
  deleteRecurring,
  frequencies,
  frequencyLabels,
  type Recurring,
  recurringSchema,
  saveRecurring,
} from '~/entities/recurring';
import { today, useRecordId } from '~/shared/lib';
import {
  Card,
  FormActions,
  FormChoices,
  FormDateField,
  FormMoneyField,
  FormTextField,
  SwitchRow,
  toOptions,
} from '~/shared/ui';

type Props = {
  recurring?: Recurring;
  accounts: Account[];
  categories: Category[];
  onDone: () => void;
};

const frequencyOptions = frequencies.map((value) => ({ value, label: frequencyLabels[value] }));

export function RecurringForm({ recurring, accounts, categories, onDone }: Props) {
  const id = useRecordId(recurring?.id);
  const form = useForm({
    resolver: zodResolver(recurringSchema),
    defaultValues: {
      type: recurring?.type ?? 'expense',
      amount: recurring?.amount ?? 0,
      accountId: recurring?.accountId ?? (accounts.length === 1 ? accounts[0].id : ''),
      categoryId: recurring?.categoryId ?? '',
      frequency: recurring?.frequency ?? 'monthly',
      date: recurring?.date ?? today(),
      note: recurring?.note ?? '',
      active: recurring?.active ?? true,
    },
  });
  const { control, setValue } = form;
  const [type, frequency] = useWatch({ control, name: ['type', 'frequency'] });
  const { field: active } = useController({ control, name: 'active' });

  return (
    <>
      <FormMoneyField control={control} name="amount" label="Valor" large autoFocus={!recurring} />
      <FormChoices
        control={control}
        name="type"
        label="Tipo"
        options={movementTypeOptions}
        segmented
        onChanged={() => setValue('categoryId', '')}
      />
      <FormTextField
        control={control}
        name="note"
        label="Nombre (opcional)"
        placeholder="Ej. Arriendo"
        maxLength={120}
      />
      <FormChoices
        control={control}
        name="categoryId"
        label="Categoría"
        grid
        options={categoryOptions(categories.filter((category) => category.type === type))}
      />
      <FormChoices
        control={control}
        name="accountId"
        label="Cuenta"
        options={toOptions(accounts)}
      />
      <FormChoices
        control={control}
        name="frequency"
        label="Se repite"
        hint={frequency === 'fortnight' ? 'El 15 y el último día de cada mes.' : undefined}
        options={frequencyOptions}
      />
      <FormDateField
        control={control}
        name="date"
        label={recurring ? 'Próxima fecha' : 'Primera fecha'}
        near="tomorrow"
      />
      {recurring && (
        <Card>
          <SwitchRow
            label="Activo"
            detail="En pausa no se anota nada, ni se pone al día después."
            value={active.value}
            onChange={active.onChange}
          />
        </Card>
      )}
      <FormActions
        form={form}
        onSave={(input) => saveRecurring(id, !recurring, input)}
        savedMessage={({ active }) =>
          active
            ? { title: 'Movimiento guardado', detail: 'Nuvora lo anotará en su fecha' }
            : { title: 'Movimiento en pausa', detail: 'No se anotará hasta que lo reanudes' }
        }
        deletion={
          recurring && {
            title: '¿Dejar de repetir este movimiento?',
            detail: 'Lo que ya se anotó se queda en tus movimientos',
            deleted: 'Ya no se repite',
            run: () => deleteRecurring(id),
          }
        }
        onDone={onDone}
      />
    </>
  );
}
