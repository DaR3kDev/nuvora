import { useState } from 'react';
import { useForm, useFormState } from 'react-hook-form';

import type { Account } from '~/entities/account';
import { type Pocket, type PocketInput, pocketSchema, savePocket } from '~/entities/pocket';
import { useRecordId } from '~/shared/lib';
import {
  convertedResolver,
  Disclosure,
  FormActions,
  FormChoices,
  FormMoneyField,
  FormOptionalDateField,
  FormTextField,
  toOptions,
} from '~/shared/ui';

import { fromPocket, toInput, usesMore, type Values } from '../model/values';
import { AutoContributions } from './auto-contributions';

type Props = {
  pocket?: Pocket;
  /** Accounts that can hold pockets. */
  accounts: Account[];
  /** With the id, to go on to the new one. */
  onDone: (id: string) => void;
};

const resolver = convertedResolver(pocketSchema, toInput);

export function PocketForm({ pocket, accounts, onDone }: Props) {
  const id = useRecordId(pocket?.id);
  const form = useForm<Values, unknown, PocketInput>({
    resolver,
    defaultValues: fromPocket(pocket, accounts),
  });
  const { control } = form;
  const { errors } = useFormState({ control });
  // Open when there is something to see: what was already chosen, or a mistake to correct.
  const [more, setMore] = useState(pocket !== undefined && usesMore(pocket));
  const open =
    more ||
    Boolean(
      errors.deadline ||
        errors.description ||
        errors.autoAmount ||
        errors.autoDay ||
        errors.incomePercent,
    );

  return (
    <>
      <FormTextField
        control={control}
        name="name"
        label="Nombre"
        placeholder="Ej. Viaje a San Andrés"
        maxLength={40}
        autoFocus={!pocket}
      />
      {!pocket && (
        <FormChoices
          control={control}
          name="accountId"
          label="¿En qué cuenta está el dinero?"
          hint="El dinero sigue en la cuenta, apartado. Luego no se puede cambiar."
          options={toOptions(accounts)}
        />
      )}
      <FormMoneyField
        control={control}
        name="goalAmount"
        label="Meta (opcional)"
        hint="Cuánto quieres reunir"
      />
      <Disclosure
        title="Más opciones"
        detail="Fecha límite, descripción y aportes automáticos"
        open={open}
        onToggle={() => setMore(!open)}
      >
        <FormOptionalDateField control={control} name="deadline" label="Fecha límite (opcional)" />
        <FormTextField
          control={control}
          name="description"
          label="Descripción (opcional)"
          placeholder="Para qué estás ahorrando"
          maxLength={200}
        />
        <AutoContributions control={control} />
      </Disclosure>
      <FormActions
        form={form}
        onSave={(input) => savePocket(id, !pocket, input)}
        savedMessage={
          pocket
            ? 'Cajita actualizada'
            : { title: 'Cajita creada', detail: 'Ya puedes hacer tu primer aporte' }
        }
        onDone={() => onDone(id)}
      />
    </>
  );
}
