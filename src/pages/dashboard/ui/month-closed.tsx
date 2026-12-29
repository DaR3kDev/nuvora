import { useCurrentMonth } from '~/entities/session';
import { useSummary } from '~/entities/summary';
import { daysLeftIn, formatMonth, rangeOf, shiftMonth, useToday } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { setPreferences, usePreferences } from '~/shared/preferences';
import { RabbitCard } from '~/shared/ui';

/** For how many days of the new month it is still news. */
const DAYS = 7;

/** In the first days of a month, offers to see how the last one went. */
export function MonthClosed() {
  const navigation = useAppNavigation();
  const month = useCurrentMonth();
  const today = useToday();
  const last = shiftMonth(month, -1);
  const seen = usePreferences((preferences) => preferences.summarySeen);
  const passed = daysLeftIn(month, rangeOf(month)[0]) - daysLeftIn(month, today);
  const fresh = passed < DAYS && seen !== last;
  const summary = useSummary(last, fresh).data;
  if (!fresh || !summary || (summary.income === 0 && summary.expense === 0)) return null;
  return (
    <RabbitCard
      face="party"
      title={`Se cerró ${formatMonth(last).split(' ')[0].toLowerCase()}`}
      detail="Mira cuánto te quedó y en qué se fue"
      actions={[
        {
          label: 'Ahora no',
          secondary: true,
          onPress: () => setPreferences({ summarySeen: last }),
        },
        { label: 'Ver resumen', onPress: () => navigation.navigate('MonthSummary') },
      ]}
    />
  );
}
