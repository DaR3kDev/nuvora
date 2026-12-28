import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { unlock } from '~/entities/app-lock';
import { MAX_USERNAME, prepareCode, signUp, signUpSchema } from '~/entities/session';
import { FormActions, FormPasswordField, FormTextField, useSave } from '~/shared/ui';

/** The app shows its screens by itself once there is a session. */
export function SignUpForm() {
  const form = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { username: '', password: '' },
  });
  const onSave = async (input: Parameters<typeof signUp>[0]) => {
    await signUp(input);
    // The password was just typed: asking for the PIN too would be redundant.
    unlock();
    await prepareCode(input);
  };
  const save = useSave({ form, onSave, savedMessage: null });
  return (
    <>
      <FormTextField
        control={form.control}
        name="username"
        label="Usuario"
        hint="Con él entras a Nuvora. Sin espacios."
        placeholder="Ej. ana.perez"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => form.setFocus('password')}
        maxLength={MAX_USERNAME}
      />
      <FormPasswordField
        control={form.control}
        name="password"
        label="Contraseña"
        hint="Mínimo 8 caracteres. Luego te damos un código por si la olvidas."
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
