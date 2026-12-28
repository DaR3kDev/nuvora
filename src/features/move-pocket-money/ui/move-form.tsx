import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import {
  movePocketMoney,
  type Pocket,
  type PocketMovementInput,
  type PocketMovementType,
  pocketMovementSchema,
} from '~/entities/pocket';
import { formatMoney, useMoney, useRecordId } from '~/shared/lib';
import { FormActions, FormChoices, FormMoneyField, FormTextField } from '~/shared/ui';

type Props = {
  type: PocketMovementType;
  pocket: Pocket;
  /** Money of the account that no pocket holds. */
  available: number;
  /** Pockets that can receive a transfer from this one. */
  targets: Pocket[];
  onDone: () => void;
};

const labels: Record<PocketMovementType, string> = {
  deposit: 'Aportar',
  withdrawal: 'Retirar',
  transfer: 'Trasladar',
};

const savedTitles: Record<PocketMovementType, string> = {
  deposit: 'Aporte guardado',
  withdrawal: 'Retiro guardado',
  transfer: 'Traslado guardado',
};

type Values = { amount: number; note: string; toPocketId: string };

const resolver = zodResolver(pocketMovementSchema);

export function MoveForm({ type, pocket, available, targets, onDone }: Props) {
  const id = useRecordId();
  const money = useMoney();
  const form = useForm<Values, unknown, PocketMovementInput>({
    resolver: async (values, context, options) => {
      const input = {
        type,
        amount: values.amount,
        note: values.note,
        ...(type !== 'deposit' && { fromPocketId: pocket.id }),
        ...(type !== 'withdrawal' && {
          toPocketId: type === 'deposit' ? pocket.id : values.toPocketId,
        }),
      } as PocketMovementInput;
      // biome-ignore lint/suspicious/noExplicitAny: the schema reads the converted values
      return resolver(input, context, options as any) as any;
    },
    defaultValues: {
      amount: 0,
      note: '',
      toPocketId: targets.length === 1 ? targets[0].id : '',
    },
  });
  const { control } = form;
  const limit =
    type === 'deposit'
      ? `${pocket.accountName} tiene ${formatMoney(Math.max(available, 0))} disponibles.`
      : `«${pocket.name}» tiene ${formatMoney(pocket.balance)}.`;

  return (
    <>
      <FormMoneyField control={control} name="amount" label="Valor" hint={limit} large autoFocus />
      {type === 'transfer' && (
        <FormChoices
          control={control}
          name="toPocketId"
          label="Hacia"
          options={targets.map(({ id: value, name }) => ({ value, label: name }))}
        />
      )}
      <FormTextField
        control={control}
        name="note"
        label="Nota (opcional)"
        placeholder="Ej. Prima de diciembre"
        maxLength={120}
      />
      <FormActions
        form={form}
        saveLabel={labels[type]}
        savedMessage={({ amount }) => ({
          title: savedTitles[type],
          detail: `${money(amount)} ${type === 'deposit' ? 'en' : 'de'} ${pocket.name}`,
        })}
        onSave={(input) => movePocketMoney(id, input)}
        onDone={onDone}
      />
    </>
  );
}
