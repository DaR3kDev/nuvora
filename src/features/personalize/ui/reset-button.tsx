import { resetPersonalization, useIsPersonalized } from '~/shared/preferences';
import { Button, Glide, toast } from '~/shared/ui';

/** Leaves the app as it came. Without asking first: the notice takes it back. */
export function ResetButton() {
  const personalized = useIsPersonalized();
  if (!personalized) return null;
  const reset = () => {
    const undo = resetPersonalization();
    toast.success('Todo quedó como al principio', {
      action: { label: 'Deshacer', onPress: undo },
    });
  };
  return (
    <Glide>
      <Button label="Restablecer todo" variant="secondary" onPress={reset} />
    </Glide>
  );
}
