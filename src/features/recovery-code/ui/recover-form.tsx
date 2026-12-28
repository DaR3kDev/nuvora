import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { unlock } from '~/entities/app-lock';
import {
  FormNewPasswordField,
  FormUserField,
  recoverAccess,
  recoverSchema,
} from '~/entities/session';
import { FormActions, FormTextField, useSave } from '~/shared/ui';

/** Leaves the user signed in, with a new code to keep. */
export function RecoverForm() {
  const form = useForm({
    resolver: zodResolver(recoverSchema),
    defaultValues: { user: '', code: '', password: '' },
  });
  const onSave = async (input: Parameters<typeof recoverAccess>[0]) => {
    await recoverAccess(input);
    unlock();
  };
  const save = useSave({ form, onSave, savedMessage: null });
  return (
    <>
      <FormUserField control={form.control} name="user" onNext={() => form.setFocus('code')} />
      <FormTextField
        control={form.control}
        name="code"
        label="Código de recuperación"
        hint="El que guardaste al crear tu cuenta o en Perfil"
        placeholder="XXXX-XXXX-XXXX-XXXX"
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => form.setFocus('password')}
        maxLength={40}
      />
      <FormNewPasswordField control={form.control} name="password" onSubmit={save} />
      <FormActions
        inline
        form={form}
        saveLabel="Cambiar contraseña"
        onSave={onSave}
        savedMessage={null}
      />
    </>
  );
}
