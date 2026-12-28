import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFormState } from 'react-hook-form';
import { removeLock } from '~/entities/app-lock';
import { deleteUser, type OwnPasswordInput, ownPasswordSchema } from '~/entities/session';
import { DeleteButton, FormPasswordField, useSave } from '~/shared/ui';

/** The app goes back to the sign-in screen by itself once there is no user. */
export function DeleteUserForm() {
  const form = useForm({
    resolver: zodResolver(ownPasswordSchema),
    defaultValues: { password: '' },
  });
  const { isSubmitting } = useFormState({ control: form.control });
  const save = useSave({
    form,
    savedMessage: { title: 'Cuenta eliminada', detail: 'También todo lo que registraste' },
    onSave: async (input: OwnPasswordInput) => {
      await deleteUser(input);
      await removeLock();
    },
  });
  return (
    <>
      <FormPasswordField
        control={form.control}
        name="password"
        label="Contraseña"
        hint="Para confirmar que eres tú"
        autoComplete="current-password"
      />
      <DeleteButton
        main
        label={isSubmitting ? 'Un momento…' : 'Eliminar mi cuenta'}
        title="¿Eliminar tu cuenta de Nuvora?"
        detail="Se borrará todo lo que has registrado. No podrás recuperarlo después."
        disabled={isSubmitting}
        onDelete={save}
      />
    </>
  );
}
