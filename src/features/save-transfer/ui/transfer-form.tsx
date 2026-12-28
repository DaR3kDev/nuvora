import { zodResolver } from '@hookform/resolvers/zod';
import { useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { Account } from '~/entities/account';
import { type MovementType, movementTypeOptions } from '~/entities/category';
import {
  createTransfer,
  deleteTransfer,
  type Transfer,
  transferSchema,
  updateTransfer,
} from '~/entities/transfer';
import { formatMoney, today, useMoney, useRecordId } from '~/shared/lib';
import {
  Choices,
  FormActions,
  FormChoices,
  FormDateField,
  FormMoneyField,
  FormTextField,
  toOptions,
} from '~/shared/ui';

type Side = 'fromAccountId' | 'toAccountId';

type Props = {
  transfer?: Transfer;
  initialAmount?: number;
  /** The account that receives a new one. */
  initialTo?: string;
  accounts: Account[];
  /** Changes to the form of an income or expense, with what was already written. */
  onOtherType?: (type: MovementType, amount: number) => void;
  onDone: () => void;
};

const typeOptions = [...movementTypeOptions, { value: 'transfer', label: 'Transferir' }] as const;

/** With two accounts, the one that is not the chosen one. */
function onlyOther(accounts: Account[], chosen: string) {
  const others = accounts.filter(({ id }) => id !== chosen);
  return chosen && others.length === 1 ? others[0].id : '';
}

export function TransferForm({
  transfer,
  initialAmount = 0,
  initialTo = '',
  accounts,
  onOtherType,
  onDone,
}: Props) {
  const id = useRecordId(transfer?.id);
  const money = useMoney();
  /** The last one stayed on the phone. */
  const waiting = useRef(false);
  const nameOf = (accountId: string) => accounts.find((one) => one.id === accountId)?.name ?? '';
  const form = useForm({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      amount: transfer?.amount ?? initialAmount,
      fromAccountId: transfer?.fromAccountId ?? onlyOther(accounts, initialTo),
      toAccountId: transfer?.toAccountId ?? initialTo,
      date: transfer?.date ?? today(),
      note: transfer?.note ?? '',
    },
  });
  const { control, getValues, setValue } = form;
  const [amount, fromId] = useWatch({ control, name: ['amount', 'fromAccountId'] });
  const from = accounts.find((account) => account.id === fromId);
  const options = toOptions(accounts);
  const targets = options.filter(({ value }) => value !== fromId);

  /** With only two accounts, choosing one decides the other. */
  function fixOther(chosen: Side, other: Side) {
    const id = getValues(chosen);
    const rest = onlyOther(accounts, id);
    if (rest) setValue(other, rest);
    else if (getValues(other) === id) setValue(other, '');
  }

  return (
    <>
      <FormMoneyField
        control={control}
        name="amount"
        label="Valor"
        large
        autoFocus={!transfer && initialAmount === 0}
      />
      {onOtherType && (
        <Choices
          label="Tipo"
          options={typeOptions}
          value="transfer"
          onChange={(next) => next !== 'transfer' && onOtherType(next, amount)}
          segmented
        />
      )}
      <FormChoices
        control={control}
        name="fromAccountId"
        label="Desde"
        hint={from && `Tiene ${formatMoney(from.balance - from.reserved)} fuera de cajitas.`}
        options={options}
        onChanged={() => fixOther('fromAccountId', 'toAccountId')}
      />
      <FormChoices
        control={control}
        name="toAccountId"
        label="Hacia"
        options={targets}
        onChanged={() => fixOther('toAccountId', 'fromAccountId')}
      />
      <FormDateField control={control} name="date" />
      <FormTextField
        control={control}
        name="note"
        label="Nota (opcional)"
        placeholder="Ej. Retiro del cajero"
        maxLength={120}
      />
      <FormActions
        form={form}
        saveLabel={transfer ? 'Guardar' : 'Transferir'}
        onSave={async (input) => {
          if (transfer) return updateTransfer(id, input);
          const names = `${nameOf(input.fromAccountId)} a ${nameOf(input.toAccountId)}`;
          waiting.current = await createTransfer(id, input, `De ${names}`);
        }}
        savedMessage={(input) => ({
          title: 'Transferencia guardada',
          detail: waiting.current
            ? 'Se enviará cuando haya conexión'
            : `${money(input.amount)} de ${nameOf(input.fromAccountId)} a ${nameOf(input.toAccountId)}`,
        })}
        deletion={
          transfer && {
            title: '¿Eliminar esta transferencia?',
            detail: 'El saldo de las dos cuentas se corrige solo',
            deleted: 'Transferencia eliminada',
            run: () => deleteTransfer(id),
          }
        }
        onDone={onDone}
      />
    </>
  );
}
