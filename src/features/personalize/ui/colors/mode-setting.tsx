import { View } from 'react-native';

import { setPreferences, type ThemeMode, themeModes, usePreferences } from '~/shared/preferences';
import { themeOf } from '~/shared/theme';
import { Press, Text } from '~/shared/ui';

const labels: Record<ThemeMode, string> = {
  system: 'Automático',
  light: 'Claro',
  dark: 'Oscuro',
};

/** Each theme as a small screen, with the color already chosen. */
export function ModeSetting() {
  const mode = usePreferences((preferences) => preferences.mode);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Tema" className="flex-row gap-3">
      {themeModes.map((option) => (
        <ModeTile
          key={option}
          mode={option}
          selected={option === mode}
          onPress={() => setPreferences({ mode: option })}
        />
      ))}
    </View>
  );
}

type TileProps = { mode: ThemeMode; selected: boolean; onPress: () => void };

function ModeTile({ mode, selected, onPress }: TileProps) {
  return (
    <Press
      boxStyle={{ flex: 1 }}
      accessibilityLabel={labels[mode]}
      checked={selected}
      onPress={onPress}
      className="gap-2"
    >
      <View
        className={`rounded-2xl border-2 p-0.5 ${selected ? 'border-foreground' : 'border-border'}`}
      >
        <View className="h-20 flex-row overflow-hidden rounded-xl">
          {mode !== 'dark' && <Miniature scheme="light" />}
          {mode !== 'light' && <Miniature scheme="dark" />}
        </View>
      </View>
      <Text
        variant="small"
        color={selected ? 'text' : 'textSecondary'}
        numberOfLines={1}
        className="text-center"
      >
        {labels[mode]}
      </Text>
    </Press>
  );
}

function Miniature({ scheme }: { scheme: 'light' | 'dark' }) {
  const accent = usePreferences((preferences) => preferences.accent);
  const pureBlack = usePreferences((preferences) => preferences.pureBlack);
  const theme = themeOf(scheme, accent, pureBlack);
  return (
    <View className="flex-1 gap-2 p-2" style={{ backgroundColor: theme.background }}>
      <View className="h-1.5 w-1/2 rounded-full" style={{ backgroundColor: theme.text }} />
      <View
        className="flex-1 justify-between rounded-md p-1.5"
        style={{ backgroundColor: theme.surface }}
      >
        <View className="h-2.5 rounded-sm" style={{ backgroundColor: theme.accent }} />
        <View className="h-1 w-3/4 rounded-full" style={{ backgroundColor: theme.border }} />
        <View className="h-1 w-1/2 rounded-full" style={{ backgroundColor: theme.border }} />
      </View>
    </View>
  );
}
