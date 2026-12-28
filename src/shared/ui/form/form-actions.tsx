import { useState } from 'react';
import { type FieldErrors, type FieldValues, useFormState } from 'react-hook-form';
import { StyleSheet } from 'react-native';
import { Spacing } from '../../theme';
import { Button } from '../button';
import { DeleteButton } from '../delete-button';
import { useMainAction } from '../main-action';
import { Glide } from '../motion';
import { toast } from '../toast';
import { type SaveOptions, useSave } from './use-save';

type Deletion = {
  /** The question before it, and what is lost. */
  title: string;
  detail?: string;
  /** What the notice says afterwards. */
  deleted: string;
  run: () => Promise<unknown>;
};

type Props<Values extends FieldValues, Input> = SaveOptions<Values, Input> & {
  saveLabel?: string;
  /** Omit it for records that do not exist yet. */
  deletion?: Deletion;
  /** Leaves the save button after the fields, for the forms that share a screen with other things. */
  inline?: boolean;
};

/** The first message, also inside a list of fields. */
function firstError(errors: FieldErrors): string | undefined {
  for (const error of Object.values(errors)) {
    if (!error || typeof error !== 'object') continue;
    if (typeof error.message === 'string') return error.message;
    const { ref: _, ...inside } = error as Record<string, unknown>;
    const found = firstError(inside as FieldErrors);
    if (found) return found;
  }
}

/** Save and delete buttons, with their pending and confirmation states. */
export function FormActions<Values extends FieldValues, Input>({
  form,
  saveLabel = 'Guardar',
  onSave,
  deletion,
  onDone,
  savedMessage,
  inline = false,
}: Props<Values, Input>) {
  const { isSubmitting, errors } = useFormState({ control: form.control });
  const [deleting, setDeleting] = useState(false);
  const save = useSave({ form, onSave, onDone, savedMessage });
  const pending = isSubmitting || deleting;
  const label = pending ? 'Un momento…' : saveLabel;
  // The field with the mistake can be out of sight while the button is not.
  useMainAction(
    { label, disabled: pending, note: firstError(errors as FieldErrors), onPress: save },
    !inline,
  );

  async function remove({ run, deleted }: Deletion) {
    setDeleting(true);
    try {
      await run();
      toast.success(deleted);
      onDone?.();
    } catch (reason) {
      toast.error((reason as Error).message);
    }
    setDeleting(false);
  }

  if (!inline && !deletion) return null;
  return (
    <Glide style={styles.actions}>
      {inline && <Button label={label} disabled={pending} onPress={save} />}
      {deletion && (
        <DeleteButton
          title={deletion.title}
          detail={deletion.detail}
          disabled={pending}
          onDelete={() => remove(deletion)}
        />
      )}
    </Glide>
  );
}

const styles = StyleSheet.create({ actions: { gap: Spacing.two } });
