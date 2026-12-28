import type { Control, FieldPath, FieldValues } from 'react-hook-form';
import { FormPasswordField, FormTextField } from '~/shared/ui';

type Connection<T extends FieldValues> = {
  // biome-ignore lint/suspicious/noExplicitAny: the schema's output type does not matter here
  control: Control<T, any, any>;
  name: FieldPath<T>;
};

/** Who is coming in. `onNext` goes to the field that follows. */
export function FormUserField<T extends FieldValues>({
  onNext,
  ...connection
}: Connection<T> & { onNext: () => void }) {
  return (
    <FormTextField
      {...connection}
      label="Usuario"
      hint="Si te registraste con un correo, escríbelo aquí"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="username"
      returnKeyType="next"
      submitBehavior="submit"
      onSubmitEditing={onNext}
    />
  );
}

/** The one that takes the place of another, at the end of its form. */
export function FormNewPasswordField<T extends FieldValues>({
  onSubmit,
  ...connection
}: Connection<T> & { onSubmit: () => void }) {
  return (
    <FormPasswordField
      {...connection}
      label="Contraseña nueva"
      hint="Mínimo 8 caracteres. En tus otros dispositivos tendrás que volver a entrar."
      autoComplete="new-password"
      returnKeyType="go"
      onSubmitEditing={onSubmit}
    />
  );
}
