import { resetPersonalization, useIsPersonalized } from '~/shared/preferences';
import { Button, Glide, toast } from '~/shared/ui';

/** Leaves the app as it came. Without asking first: the notice takes it back. */
export function ResetButton() {
  const personalized = useIsPersonalized();
  if (!personalized) return null;
  const reset = () => {
    const undo = resetPersonalization();
    toast.success('Aspecto restablecido', {
      action: { label: 'Deshacer', onPress: undo },
    });
  };
  return (
    <Glide>
      <Button label="Restablecer el aspecto" variant="secondary" onPress={reset} />
    </Glide>
  );
}
