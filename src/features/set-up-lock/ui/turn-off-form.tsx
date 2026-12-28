import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import { removeLock } from '~/entities/app-lock';
import { FormActions, FormTextField } from '~/shared/ui';

import { confirmPin } from '../lib/confirm-pin';
import { pinFieldProps } from './pin-form';

const formSchema = z.object({ current: z.string().min(1, 'Escribe tu PIN actual.') });

export function TurnOffForm({ onDone }: { onDone: () => void }) {
  const form = useForm({ resolver: zodResolver(formSchema), defaultValues: { current: '' } });
  return (
    <>
      <FormTextField control={form.control} name="current" label="PIN actual" {...pinFieldProps} />
      <FormActions
        inline
        form={form}
        saveLabel="Quitar bloqueo"
        savedMessage="Bloqueo quitado"
        onSave={async ({ current }) => {
          await confirmPin(current);
          await removeLock();
        }}
        onDone={onDone}
      />
    </>
  );
}
