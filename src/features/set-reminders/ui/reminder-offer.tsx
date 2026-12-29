import { canRemind, setReminders, useHasReminders } from '~/entities/reminders';
import { askToNotify } from '~/shared/notifications';
import { setPreferences, usePreferences } from '~/shared/preferences';
import { RabbitCard, toast } from '~/shared/ui';

import { usualReminders } from '../model/usual';

/** Asks once, on the first screen, whether to remember things. Before the phone does. */
export function ReminderOffer({ userId }: { userId: string }) {
  const chosen = useHasReminders(userId);
  const offered = usePreferences((preferences) => preferences.remindersOffered);
  if (!canRemind || chosen || offered) return null;

  async function accept() {
    const allowed = await askToNotify().catch(() => false);
    setPreferences({ remindersOffered: true });
    if (allowed) {
      setReminders(userId, usualReminders);
      toast.success('Listo. Cámbialos cuando quieras en Perfil › Recordatorios');
    } else {
      toast.info('Tu teléfono no lo permitió. Puedes activarlos en Perfil › Recordatorios');
    }
  }

  return (
    <RabbitCard
      face="hello"
      title="¿Te ayudo a no olvidar nada?"
      detail="Te aviso para anotar tus gastos, de tus pagos y de cómo cerró el mes"
      actions={[
        {
          label: 'Ahora no',
          secondary: true,
          onPress: () => setPreferences({ remindersOffered: true }),
        },
        { label: 'Sí, avísame', onPress: accept },
      ]}
    />
  );
}
