import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import {
  type Account,
  accountTypeLabels,
  accountTypes,
  deleteAccount,
  saveAccount,
} from '~/entities/account';
import { useRecordId } from '~/shared/lib';
import { FormActions, FormChoices, FormMoneyField, FormTextField } from '~/shared/ui';

import { formSchema, fromAccount } from '../model/form-schema';
import { CardFields } from './card-fields';

type Props = {
  account?: Account;
  onDone: () => void;
  /** Not `onDone`: the screen before showed the account. */
  onDeleted: () => void;
};

const typeOptions = accountTypes.map((value) => ({ value, label: accountTypeLabels[value] }));
const signOptions = [
  { value: 'positive', label: 'Tengo' },
  { value: 'negative', label: 'Debo' },
] as const;

export function AccountForm({ account, onDone, onDeleted }: Props) {
  const id = useRecordId(account?.id);
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: fromAccount(account),
  });
  const { control, getValues, setValue } = form;
  const [sign, type] = useWatch({ control, name: ['sign', 'type'] });

  return (
    <>
      <FormTextField
        control={control}
        name="name"
        label="Nombre"
        placeholder="Ej. Billetera"
        maxLength={40}
        autoFocus={!account}
      />
      <FormChoices
        control={control}
        name="type"
        label="Tipo"
        options={typeOptions}
        // A card usually starts with a debt, and the rest with money.
        onChanged={() =>
          !account && setValue('sign', getValues('type') === 'card' ? 'negative' : 'positive')
        }
      />
      <FormChoices
        control={control}
        name="sign"
        label={account ? 'Al empezar a usar Nuvora' : 'Hoy en esta cuenta'}
        options={signOptions}
      />
      <FormMoneyField
        control={control}
        name="initialBalance"
        label={
          account ? 'Saldo inicial' : sign === 'negative' ? '¿Cuánto debes?' : '¿Cuánto tienes?'
        }
        hint={account ? undefined : 'Nuvora parte de este valor y lo cambia con cada movimiento'}
      />
      {type === 'card' && <CardFields control={control} />}
      <FormActions
        form={form}
        onSave={(input) => saveAccount(id, !account, input)}
        savedMessage={({ name }) => ({
          title: account ? 'Cuenta actualizada' : 'Cuenta creada',
          detail: name,
        })}
        deletion={
          account && {
            title: `¿Eliminar «${account.name}»?`,
            deleted: 'Cuenta eliminada',
            run: () => deleteAccount(id),
            onDeleted,
          }
        }
        onDone={onDone}
      />
    </>
  );
}
