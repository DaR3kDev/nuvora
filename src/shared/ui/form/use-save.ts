import { type FieldValues, type UseFormReturn, useFormState } from 'react-hook-form';

export type SaveOptions<Values extends FieldValues, Input> = {
  form: UseFormReturn<Values, unknown, Input>;
  /** Runs only when the schema accepts the values. */
  onSave: (input: Input) => Promise<unknown>;
  onDone?: () => void;
};

/**
 * Sends the form, from its button or from the keyboard. A failure becomes the form's `root` error,
 * which `FormActions` shows.
 */
export function useSave<Values extends FieldValues, Input>({
  form,
  onSave,
  onDone,
}: SaveOptions<Values, Input>) {
  const { isSubmitting } = useFormState({ control: form.control });
  const submit = form.handleSubmit(async (input) => {
    try {
      await onSave(input);
      onDone?.();
    } catch (reason) {
      form.setError('root', { message: (reason as Error).message });
    }
  });
  return () => {
    if (!isSubmitting) submit();
  };
}
