import { View } from 'react-native';

import { type LogoLook, logos, setPreferences, usePreferences } from '~/shared/preferences';
import { Logo, Press, Text } from '~/shared/ui';

const labels: Record<LogoLook, string> = {
  rabbit: 'Conejo',
  fox: 'Zorro',
  owl: 'Búho',
  mountain: 'Montaña',
  sunset: 'Atardecer',
  forest: 'Bosque',
  balloon: 'Globo',
  plant: 'Planta',
};

/** What the mark of the app looks like inside of it. The one on the phone's screen is always the same. */
export function LogoSetting() {
  const logo = usePreferences((preferences) => preferences.logo);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Logo"
      className="-mx-1 flex-row flex-wrap gap-y-2"
    >
      {logos.map((look) => (
        <Press
          key={look}
          boxStyle={{ width: '25%', paddingHorizontal: 4 }}
          accessibilityLabel={labels[look]}
          checked={look === logo}
          onPress={() => setPreferences({ logo: look })}
          className={`items-center gap-2 rounded-2xl border bg-popover pt-4 pb-3 ${look === logo ? 'border-foreground' : 'border-popover'}`}
        >
          <Logo look={look} size={48} />
          <Text variant="small" color={look === logo ? 'text' : 'textSecondary'} numberOfLines={1}>
            {labels[look]}
          </Text>
        </Press>
      ))}
    </View>
  );
}
