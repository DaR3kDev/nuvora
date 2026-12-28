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
import { today, useMoney, useRecordId } from '~/shared/lib';
import { setPreferences, usePreferences } from '~/shared/preferences';
import {
  Choices,
  FormActions,
  FormChoices,
  FormDateField,
  FormMoneyField,
  FormTextField,
} from '~/shared/ui';

import { PartHint } from './part-hint';

type Props = {
  transaction?: Transaction;
  /** Of a new one. */
  initialType?: Transaction['type'];
  initialAmount?: number;
  /** Changes to the form of a transfer, with what was already written. */
  onTransfer?: (amount: number) => void;
  accounts: Account[];
  categories: Category[];
  onDone: () => void;
};

const typeOptions = [
  { value: 'expense', label: 'Gasto' },
  { value: 'income', label: 'Ingreso' },
] as const;
const transferOption = { value: 'transfer', label: 'Transferir' } as const;

/** The only one, or the one of the last movement: most people pay from the same place. */
function usualAccount(accounts: Account[]) {
  if (accounts.length === 1) return accounts[0].id;
  const { lastAccountId } = usePreferences.getState();
  return accounts.some(({ id }) => id === lastAccountId) ? lastAccountId : '';
}

export function TransactionForm({
  transaction,
  initialType = 'expense',
  initialAmount = 0,
  onTransfer,
  accounts,
  categories,
  onDone,
}: Props) {
  const id = useRecordId(transaction?.id);
  const money = useMoney();
  /** "$ 45.000 en Mercado" */
  const describe = (movement: { amount: number; categoryId: string }) => {
    const category = categories.find((one) => one.id === movement.categoryId);
    return category ? `${money(movement.amount)} en ${category.name}` : money(movement.amount);
  };
  const form = useForm({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: transaction?.type ?? initialType,
      amount: transaction?.amount ?? initialAmount,
      accountId: transaction?.accountId ?? usualAccount(accounts),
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
      <FormMoneyField
        control={control}
        name="amount"
        label="Valor"
        large
        autoFocus={!transaction && initialAmount === 0}
      />
      <Choices
        label="Tipo"
        options={onTransfer ? [...typeOptions, transferOption] : typeOptions}
        value={type}
        onChange={(next) => {
          if (next === 'transfer') return onTransfer?.(amount);
          if (next === type) return;
          setValue('type', next);
          setValue('categoryId', '');
        }}
        segmented
      />
      <FormChoices
        control={control}
        name="categoryId"
        label="Categoría"
        grid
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
      <FormDateField control={control} name="date" />
      <FormTextField
        control={control}
        name="note"
        label="Nota (opcional)"
        placeholder="Ej. Almuerzo con Laura"
        maxLength={120}
      />
      <FormActions
        form={form}
        onSave={async (input) => {
          await saveTransaction(id, !transaction, input);
          if (!transaction) setPreferences({ lastAccountId: input.accountId });
        }}
        savedMessage={(input) => ({
          title: input.type === 'income' ? 'Ingreso guardado' : 'Gasto guardado',
          detail: describe(input),
        })}
        deletion={
          transaction && {
            title:
              transaction.type === 'income' ? '¿Eliminar este ingreso?' : '¿Eliminar este gasto?',
            detail: `${describe(transaction)}. El saldo de la cuenta se corrige solo.`,
            deleted: transaction.type === 'income' ? 'Ingreso eliminado' : 'Gasto eliminado',
            run: () => deleteTransaction(id),
          }
        }
        onDone={onDone}
      />
    </>
  );
}
