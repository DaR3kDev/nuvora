import { useWindowDimensions, View } from 'react-native';

import { shortcutLooks } from '~/features/personalize';
import { type AppNavigation, useAppNavigation } from '~/shared/navigation';
import { type Shortcut, usePreferences } from '~/shared/preferences';
import { Icon, Press, Text } from '~/shared/ui';

const open: Record<Shortcut, (navigation: AppNavigation) => void> = {
  budgets: ({ navigate }) => navigate('Budgets'),
  debts: ({ navigate }) => navigate('Debts'),
  recurring: ({ navigate }) => navigate('RecurringList'),
  transfer: ({ navigate }) => navigate('Transaction', { id: 'new', type: 'transfer' }),
  salary: ({ navigate }) => navigate('Salary'),
  compare: ({ navigate }) => navigate('Compare'),
  categories: ({ navigate }) => navigate('Categories'),
  search: ({ navigate }) => navigate('Search'),
};

/** Below this width, measured in letters of normal size, a long word does not fit in a third. */
const NARROW = 340;

/** The ones the person chose, in up to three columns. */
export function Shortcuts() {
  const chosen = usePreferences((preferences) => preferences.shortcuts);
  if (chosen.length === 0) return null;
  const width = `${100 / Math.min(chosen.length, 3)}%` as const;
  return (
    <View className="-mx-1 flex-row flex-wrap gap-y-2">
      {chosen.map((shortcut) => (
        <View key={shortcut} className="px-1" style={{ width }}>
          <ShortcutButton shortcut={shortcut} />
        </View>
      ))}
    </View>
  );
}

function ShortcutButton({ shortcut }: { shortcut: Shortcut }) {
  const navigation = useAppNavigation();
  const { width, fontScale } = useWindowDimensions();
  const { label, icon } = shortcutLooks[shortcut];
  return (
    <Press
      onPress={() => open[shortcut](navigation)}
      className="min-h-20 items-center justify-center gap-2 rounded-2xl bg-popover px-1 py-2 hover:bg-secondary active:bg-secondary"
    >
      <Icon icon={icon} size={22} color="textSecondary" />
      <Text
        variant="small"
        numberOfLines={1}
        adjustsFontSizeToFit
        className={width / fontScale < NARROW ? 'text-xs' : ''}
      >
        {label}
      </Text>
    </Press>
  );
}
