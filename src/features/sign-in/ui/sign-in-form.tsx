import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { unlock } from '~/entities/app-lock';
import { FormUserField, signIn, signInSchema } from '~/entities/session';
import { FormActions, FormPasswordField, useSave } from '~/shared/ui';

/** The app shows its screens by itself once there is a session. */
export function SignInForm() {
  const form = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { user: '', password: '' },
  });
  const onSave = async (input: Parameters<typeof signIn>[0]) => {
    await signIn(input);
    // The password was just typed: asking for the PIN too would be redundant.
    unlock();
  };
  const save = useSave({ form, onSave, savedMessage: null });
  return (
    <>
      <FormUserField control={form.control} name="user" onNext={() => form.setFocus('password')} />
      <FormPasswordField
        control={form.control}
        name="password"
        label="Contraseña"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={save}
      />
      <FormActions inline form={form} saveLabel="Entrar" onSave={onSave} savedMessage={null} />
    </>
  );
}
