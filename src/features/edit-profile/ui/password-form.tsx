import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { changePassword, passwordSchema } from '~/entities/session';
import { FormActions, FormPasswordField, useSave } from '~/shared/ui';

const savedMessage = 'Cambiaste tu contraseña.';

export function PasswordForm({ onDone }: { onDone: () => void }) {
  const form = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { current: '', next: '' },
  });
  const save = useSave({ form, onSave: changePassword, onDone, savedMessage });
  return (
    <>
      <FormPasswordField
        control={form.control}
        name="current"
        label="Contraseña actual"
        autoComplete="current-password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => form.setFocus('next')}
      />
      <FormPasswordField
        control={form.control}
        name="next"
        label="Contraseña nueva"
        hint="Mínimo 8 caracteres. En tus otros dispositivos tendrás que volver a entrar."
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={save}
      />
      <FormActions
        form={form}
        saveLabel="Cambiar contraseña"
        onSave={changePassword}
        onDone={onDone}
        savedMessage={savedMessage}
      />
    </>
  );
}
