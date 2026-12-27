import { useState } from 'react';
import { type FieldValues, useFormState } from 'react-hook-form';
import { StyleSheet } from 'react-native';
import { Spacing } from '../../theme';
import { Button } from '../button';
import { DeleteButton } from '../delete-button';
import { Glide } from '../motion';
import { toast } from '../toast';
import { type SaveOptions, useSave } from './use-save';

type Props<Values extends FieldValues, Input> = SaveOptions<Values, Input> & {
  saveLabel?: string;
  /** Omit it for records that do not exist yet. */
  onDelete?: () => Promise<unknown>;
};

/** Save and delete buttons, with their pending and confirmation states. */
export function FormActions<Values extends FieldValues, Input>({
  form,
  saveLabel = 'Guardar',
  onSave,
  onDelete,
  onDone,
  savedMessage,
}: Props<Values, Input>) {
  const { isSubmitting } = useFormState({ control: form.control });
  const [deleting, setDeleting] = useState(false);
  const save = useSave({ form, onSave, onDone, savedMessage });
  const pending = isSubmitting || deleting;

  async function remove(action: () => Promise<unknown>) {
    setDeleting(true);
    try {
      await action();
      toast.success('Se eliminó.');
      onDone?.();
    } catch (reason) {
      toast.error((reason as Error).message);
    }
    setDeleting(false);
  }

  return (
    <Glide style={styles.actions}>
      <Button label={pending ? 'Un momento…' : saveLabel} disabled={pending} onPress={save} />
      {onDelete && <DeleteButton disabled={pending} onDelete={() => remove(onDelete)} />}
    </Glide>
  );
}

const styles = StyleSheet.create({ actions: { gap: Spacing.two } });
