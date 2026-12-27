import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFormState } from 'react-hook-form';
import { View } from 'react-native';

import { removeLock } from '~/entities/app-lock';
import { type DeleteUserInput, deleteUser, deleteUserSchema } from '~/entities/session';
import { deleteExport } from '~/shared/export-file';
import { DeleteButton, FormError, FormPasswordField, useSave } from '~/shared/ui';

/** The app goes back to the sign-in screen by itself once there is no user. */
export function DeleteUserForm() {
  const form = useForm({
    resolver: zodResolver(deleteUserSchema),
    defaultValues: { password: '' },
  });
  const { isSubmitting, errors } = useFormState({ control: form.control });
  const save = useSave({
    form,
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
      <View className="gap-3">
        {errors.root?.message && <FormError message={errors.root.message} />}
        <DeleteButton
          label={isSubmitting ? 'Un momento…' : 'Eliminar mi cuenta'}
          detail="Se borrará todo lo que has registrado. No podrás recuperarlo después."
          disabled={isSubmitting}
          onDelete={save}
        />
      </View>
    </>
  );
}
