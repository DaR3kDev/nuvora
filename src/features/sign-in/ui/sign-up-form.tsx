import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { unlock } from '~/entities/app-lock';
import { signUp, signUpSchema } from '~/entities/session';
import { FormActions, FormPasswordField, FormTextField, useSave } from '~/shared/ui';

/** The app shows its screens by itself once there is a session. */
export function SignUpForm() {
  const form = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', email: '', password: '' },
  });
  const onSave = async (input: Parameters<typeof signUp>[0]) => {
    await signUp(input);
    // The password was just typed: asking for the PIN too would be redundant.
    unlock();
  };
  const save = useSave({ form, onSave, savedMessage: null });
  return (
    <>
      <FormTextField
        control={form.control}
        name="name"
        label="Nombre"
        placeholder="Ana"
        autoComplete="name"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => form.setFocus('email')}
        maxLength={60}
      />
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
      <FormPasswordField
        control={form.control}
        name="password"
        label="Contraseña"
        hint="Mínimo 8 caracteres."
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={save}
      />
      <FormActions
        inline
        form={form}
        saveLabel="Crear cuenta"
        onSave={onSave}
        savedMessage={null}
      />
    </>
  );
}
