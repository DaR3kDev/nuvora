import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { createRecoveryCode, ownPasswordSchema } from '~/entities/session';
import { FormActions, FormPasswordField, Text, useSave } from '~/shared/ui';

export function NewCodeForm({ onCreated }: { onCreated: (code: string) => void }) {
  const form = useForm({
    resolver: zodResolver(ownPasswordSchema),
    defaultValues: { password: '' },
  });
  const onSave = async (input: Parameters<typeof createRecoveryCode>[0]) =>
    onCreated(await createRecoveryCode(input));
  const save = useSave({ form, onSave, savedMessage: null });
  return (
    <>
      <Text color="textSecondary">
        Sirve para elegir otra contraseña si olvidas la tuya. Al crear uno nuevo, el anterior deja
        de servir.
      </Text>
      <FormPasswordField
        control={form.control}
        name="password"
        label="Contraseña"
        hint="Para confirmar que eres tú"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={save}
      />
      <FormActions form={form} saveLabel="Crear código" onSave={onSave} savedMessage={null} />
    </>
  );
}
