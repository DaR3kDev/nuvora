import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFormState } from 'react-hook-form';
import { removeLock } from '~/entities/app-lock';
import { type DeleteUserInput, deleteUser, deleteUserSchema } from '~/entities/session';
import { deleteExport } from '~/shared/export-file';
import { DeleteButton, FormPasswordField, useSave } from '~/shared/ui';

/** The app goes back to the sign-in screen by itself once there is no user. */
export function DeleteUserForm() {
  const form = useForm({
    resolver: zodResolver(deleteUserSchema),
    defaultValues: { password: '' },
  });
  const { isSubmitting } = useFormState({ control: form.control });
  const save = useSave({
    form,
    savedMessage: 'Eliminamos tu cuenta y todo lo que registraste.',
    onSave: async (input: DeleteUserInput) => {
      await deleteUser(input);
      deleteExport();
      await removeLock();
    },
  });
  return (
    <>
      <FormPasswordField
        control={form.control}
        name="password"
        label="Contraseña"
        hint="Para confirmar que eres tú."
        autoComplete="current-password"
      />
      <DeleteButton
        label={isSubmitting ? 'Un momento…' : 'Eliminar mi cuenta'}
        detail="Se borrará todo lo que has registrado. No podrás recuperarlo después."
        disabled={isSubmitting}
        onDelete={save}
      />
    </>
  );
}
