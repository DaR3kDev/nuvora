import { canRemind } from '~/entities/reminders';
import { useSession } from '~/entities/session';
import { ReminderSwitches } from '~/features/set-reminders';
import { EmptyState, FormScreen } from '~/shared/ui';

export function RemindersPage() {
  const { user } = useSession();
  return (
    <FormScreen>
      {!canRemind ? (
        <EmptyState
          title="Disponible en el teléfono"
          detail="Los avisos funcionan en la app para Android y iOS."
        />
      ) : (
        user && <ReminderSwitches userId={user.id} />
      )}
    </FormScreen>
  );
}
