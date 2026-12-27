import { useState } from 'react';
import { type FieldValues, useFormState } from 'react-hook-form';
import { StyleSheet } from 'react-native';
import { Spacing } from '../../theme';
import { Button } from '../button';
import { DeleteButton } from '../delete-button';
import { Glide } from '../motion';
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
    }
    setDeleting(false);
  }

  return (
    <Glide style={styles.actions}>
      {errors.root?.message && <FormError message={errors.root.message} />}
      <Button label={pending ? 'Un momento…' : saveLabel} disabled={pending} onPress={save} />
      {onDelete && <DeleteButton disabled={pending} onDelete={() => remove(onDelete)} />}
    </Glide>
  );
}

const styles = StyleSheet.create({ actions: { gap: Spacing.two } });
