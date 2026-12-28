import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import { PIN_LENGTH, pinSchema, setPin } from '~/entities/app-lock';
import { FormActions, FormTextField } from '~/shared/ui';

import { confirmPin } from '../lib/confirm-pin';

type Props = {
  userId: string;
  /** Changing a PIN asks for the current one. */
  hasPin: boolean;
  onDone?: () => void;
};

const formSchema = z
  .object({ current: z.string(), pin: pinSchema, repeated: z.string() })
  .refine(({ pin, repeated }) => pin === repeated, {
    path: ['repeated'],
    message: 'Los dos PIN no coinciden.',
  });

export const pinFieldProps = {
  secureTextEntry: true,
  keyboardType: 'number-pad',
  autoComplete: 'off',
  maxLength: PIN_LENGTH,
} as const;

export function PinForm({ userId, hasPin, onDone }: Props) {
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { current: '', pin: '', repeated: '' },
  });
  const { control } = form;

  return (
    <>
      {hasPin && (
        <FormTextField control={control} name="current" label="PIN actual" {...pinFieldProps} />
      )}
      <FormTextField
        control={control}
        name="pin"
        label={hasPin ? 'PIN nuevo' : 'PIN'}
        hint={`${PIN_LENGTH} números, distintos del PIN de tu teléfono.`}
        {...pinFieldProps}
      />
      <FormTextField control={control} name="repeated" label="Repite el PIN" {...pinFieldProps} />
      <FormActions
        inline
        form={form}
        saveLabel={hasPin ? 'Cambiar PIN' : 'Activar bloqueo'}
        savedMessage={hasPin ? 'PIN cambiado' : 'Bloqueo activado'}
        onSave={async ({ current, pin }) => {
          if (hasPin) await confirmPin(current);
          await setPin(userId, pin);
        }}
        onDone={onDone}
      />
    </>
  );
}
