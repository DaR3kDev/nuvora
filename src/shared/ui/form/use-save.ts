import { useRef } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { toast } from '../feedback/toast';

/** What was saved and, if it helps, which one or how much. */
export type SavedMessage = string | { title: string; detail?: string };

export type SaveOptions<Values extends FieldValues, Input> = {
  form: UseFormReturn<Values, unknown, Input>;
  /** Runs only when the schema accepts the values. */
  onSave: (input: Input) => Promise<unknown>;
  onDone?: () => void;
  /** What the notice says afterwards. `null` when the next screen already makes it clear. */
  savedMessage: SavedMessage | ((input: Input) => SavedMessage) | null;
};

/** Sends the form, from its button or from the keyboard, and announces how it went. */
export function useSave<Values extends FieldValues, Input>({
  form,
  onSave,
  onDone,
  savedMessage,
}: SaveOptions<Values, Input>) {
  // Not the form's state: two quick taps arrive before the button is drawn as disabled, and the
  // second one would also go back one more screen.
  const busy = useRef(false);
  const left = useRef(false);
  const submit = form.handleSubmit(async (input) => {
    // The error of the last try is no longer true.
    toast.clear();
    try {
      await onSave(input);
    } catch (reason) {
      toast.error((reason as Error).message);
      return;
    }
    if (savedMessage) {
      const said = typeof savedMessage === 'function' ? savedMessage(input) : savedMessage;
      if (typeof said === 'string') toast.success(said);
      else toast.success(said.title, { detail: said.detail });
    }
    if (!onDone) return;
    onDone();
    // The form can still be tapped while its screen leaves.
    left.current = true;
  });
  return async () => {
    if (busy.current || left.current) return;
    busy.current = true;
    await submit();
    busy.current = false;
  };
}
