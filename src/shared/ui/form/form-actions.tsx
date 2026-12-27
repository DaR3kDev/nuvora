import { useState } from 'react';
import { type FieldValues, useFormState } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { Spacing } from '../../theme';
import { Button } from '../button';
import { FormError } from '../status';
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
    setDeleting(true);
    try {
      await action();
      onDone?.();
    } catch (reason) {
      form.setError('root', { message: (reason as Error).message });
      setConfirming(false);
    }
    setDeleting(false);
  }

  return (
    <View style={styles.actions}>
      {errors.root?.message && <FormError message={errors.root.message} />}
      <Button label={pending ? 'Un momento…' : saveLabel} disabled={pending} onPress={save} />
      {onDelete && !confirming && (
        <Button
          label="Eliminar"
          variant="danger"
          disabled={pending}
          onPress={() => setConfirming(true)}
        />
      )}
      {onDelete && confirming && (
        <View style={styles.confirm}>
          <View style={styles.grow}>
            <Button
              label="Cancelar"
              variant="secondary"
              disabled={pending}
              onPress={() => setConfirming(false)}
            />
          </View>
          <View style={styles.grow}>
            <Button
              label="Sí, eliminar"
              variant="danger"
              disabled={pending}
              onPress={() => remove(onDelete)}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: Spacing.two },
  confirm: { flexDirection: 'row', gap: Spacing.two },
  grow: { flex: 1 },
});
