import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import type { Account } from '~/entities/account';
import { type Category, CategorySymbol } from '~/entities/category';
import {
  deleteTransaction,
  saveTransaction,
  type Transaction,
  transactionSchema,
} from '~/entities/transaction';
import { today, useRecordId } from '~/shared/lib';
import { Choices, FormActions, FormChoices, FormMoneyField, FormTextField } from '~/shared/ui';

import { PartHint } from './part-hint';

type Props = {
  transaction?: Transaction;
  /** Of a new one. */
  initialType?: Transaction['type'];
  accounts: Account[];
  categories: Category[];
  onDone: () => void;
};

const typeOptions = [
  { value: 'expense', label: 'Gasto' },
  { value: 'income', label: 'Ingreso' },
] as const;

export function TransactionForm({
  transaction,
  initialType = 'expense',
  accounts,
  categories,
  onDone,
}: Props) {
  const id = useRecordId(transaction?.id);
  const form = useForm({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: transaction?.type ?? initialType,
      amount: transaction?.amount ?? 0,
      accountId: transaction?.accountId ?? (accounts.length === 1 ? accounts[0].id : ''),
      categoryId: transaction?.categoryId ?? '',
      date: transaction?.date ?? today(),
      note: transaction?.note ?? '',
    },
  });
  const { control, setValue } = form;
  const [type, date, amount, categoryId] = useWatch({
    control,
    name: ['type', 'date', 'amount', 'categoryId'],
  });

  return (
    <>
      <FormChoices
        control={control}
        name="type"
        label="Tipo"
        options={typeOptions}
        onChanged={() => setValue('categoryId', '')}
      />
      <FormMoneyField
        control={control}
        name="amount"
        label="Valor"
        large
        autoFocus={!transaction}
      />
      <FormChoices
        control={control}
        name="categoryId"
        label="Categoría"
        options={categories
          .filter((category) => category.type === type)
          .map(({ id: value, name, icon }) => ({
            value,
            label: name,
            icon: <CategorySymbol icon={icon} />,
          }))}
      />
      {type === 'expense' && (
        <PartHint
          saved={transaction}
          categories={categories}
          categoryId={categoryId}
          amount={amount}
          date={date}
        />
      )}
      <FormChoices
        control={control}
        name="accountId"
        label="Cuenta"
        options={accounts.map(({ id: value, name }) => ({ value, label: name }))}
      />
      <FormTextField
        control={control}
        name="date"
        label="Fecha"
        placeholder="AAAA-MM-DD"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      <Choices
        label="Fechas rápidas"
        options={[
          { value: today(), label: 'Hoy' },
          { value: today(-1), label: 'Ayer' },
        ]}
        value={date}
        onChange={(value) => setValue('date', value, { shouldValidate: true })}
      />
      <FormTextField
        control={control}
        name="note"
        label="Nota (opcional)"
        placeholder="Ej. Almuerzo con Laura"
        maxLength={120}
      />
      <FormActions
        form={form}
        onSave={(input) => saveTransaction(id, !transaction, input)}
        onDelete={transaction && (() => deleteTransaction(id))}
        onDone={onDone}
      />
    </>
  );
}
