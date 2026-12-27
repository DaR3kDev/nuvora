import { useState } from 'react';
import { type FieldValues, useFormState } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { Spacing } from '../../theme';
import { Button } from '../button';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogContent,
  AlertDialogFooter,
} from '../gluestack/alert-dialog';
import { FormError } from '../status';
import { Text } from '../text';
import { type SaveOptions, useSave } from './use-save';

type Props<Values extends FieldValues, Input> = SaveOptions<Values, Input> & {
  saveLabel?: string;
  /** Omit it for records that do not exist yet. */
  onDelete?: () => Promise<unknown>;
};

/** Save and delete buttons, with their pending, confirmation and error states. */
export function FormActions<Values extends FieldValues, Input>({
  form,
  saveLabel = 'Guardar',
  onSave,
  onDelete,
  onDone,
}: Props<Values, Input>) {
  const { isSubmitting, errors } = useFormState({ control: form.control });
  const [deleting, setDeleting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const save = useSave({ form, onSave, onDone });
  const pending = isSubmitting || deleting;

  async function remove(action: () => Promise<unknown>) {
    form.clearErrors('root');
    setConfirming(false);
    setDeleting(true);
    try {
      await action();
      onDone?.();
    } catch (reason) {
      form.setError('root', { message: (reason as Error).message });
    }
    setDeleting(false);
  }

  return (
    <View style={styles.actions}>
      {errors.root?.message && <FormError message={errors.root.message} />}
      <Button label={pending ? 'Un momento…' : saveLabel} disabled={pending} onPress={save} />
      {onDelete && (
        <>
          <Button
            label="Eliminar"
            variant="danger"
            disabled={pending}
            onPress={() => setConfirming(true)}
          />
          <AlertDialog isOpen={confirming} onClose={() => setConfirming(false)}>
            <AlertDialogBackdrop />
            <AlertDialogContent aria-label="Confirmar eliminación">
              <Text variant="heading" accessibilityRole="header">
                ¿Eliminar?
              </Text>
              <Text color="textSecondary">No podrás recuperarlo después.</Text>
              <AlertDialogFooter>
                <Button label="Cancelar" variant="secondary" onPress={() => setConfirming(false)} />
                <Button label="Sí, eliminar" variant="danger" onPress={() => remove(onDelete)} />
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ actions: { gap: Spacing.two } });
