import { useState } from 'react';

import { useCurrentMonth } from '~/entities/session';
import { markQuietDay, type Streak, useStreak } from '~/entities/streak';
import { countOf, today } from '~/shared/lib';
import { usePreferences } from '~/shared/preferences';
import { RabbitCard, toast } from '~/shared/ui';

const titleOf = ({ days }: Streak) =>
  days === 0 ? 'Empieza tu racha hoy' : `Llevas ${countOf(days, 'día', 'días')} anotando`;

const detailOf = ({ days, today: done }: Streak) => {
  if (done) return days === 1 ? 'Mañana anota algo y serán dos' : 'Hoy ya está. Nos vemos mañana';
  return days === 0
    ? 'Anota algo cada día y verás crecer el número'
    : 'Anota algo hoy para no perderla';
};

/** The days in a row with something written down. Only next to the month that is running. */
export function StreakCard({ month }: { month: string }) {
  const current = useCurrentMonth();
  const guideHidden = usePreferences((preferences) => preferences.guideHidden);
  const shown = month === current && guideHidden;
  const streak = useStreak(shown);
  const [saving, setSaving] = useState(false);
  if (!shown || !streak) return null;

  async function markQuiet() {
    setSaving(true);
    try {
      await markQuietDay(today());
      toast.success('Listo, hoy también cuenta');
    } catch (reason) {
      toast.error((reason as Error).message);
    }
    setSaving(false);
  }

  const quiet = { label: 'Hoy no gasté', secondary: true, disabled: saving, onPress: markQuiet };
  return (
    <RabbitCard
      face={streak.today ? 'party' : streak.days > 0 ? 'waiting' : 'hello'}
      title={titleOf(streak)}
      detail={detailOf(streak)}
      actions={streak.today ? [] : [quiet]}
    />
  );
}
