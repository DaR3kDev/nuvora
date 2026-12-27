import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { unlock } from '~/entities/app-lock';
import { signIn, signInSchema } from '~/entities/session';
import { FormActions, FormTextField, useSave } from '~/shared/ui';

/** The app shows its screens by itself once there is a session. */
export function SignInForm() {
  const form = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });
  const onSave = async (input: Parameters<typeof signIn>[0]) => {
    await signIn(input);
    // The password was just typed: asking for the PIN too would be redundant.
    unlock();
  };
  const save = useSave({ form, onSave });
  return (
    <>
      <FormTextField
        control={form.control}
        name="email"
        label="Correo"
        placeholder="ana@correo.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => form.setFocus('password')}
      />
      <FormTextField
        control={form.control}
        name="password"
        label="Contraseña"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={save}
      />
      <FormActions form={form} saveLabel="Entrar" onSave={onSave} />
    </>
  );
}
