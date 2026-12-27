import IconCheck from '@tabler/icons-react-native/IconCheck';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { type Accent, accents, setPreferences, usePreferences } from '~/shared/preferences';
import { accentColors, useColorScheme } from '~/shared/theme';
import { Appear, Icon, usePressScale } from '~/shared/ui';

const labels: Record<Accent, string> = {
  violet: 'Violeta',
  blue: 'Azul',
  teal: 'Turquesa',
  pink: 'Fucsia',
  amber: 'Ámbar',
};

export function AccentSetting() {
  const accent = usePreferences((preferences) => preferences.accent);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Color" className="flex-row gap-3">
      {accents.map((value) => (
        <Swatch key={value} value={value} selected={value === accent} />
      ))}
    </View>
  );
}

function Swatch({ value, selected }: { value: Accent; selected: boolean }) {
  const scheme = useColorScheme();
  const { style, handlers } = usePressScale();
  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={labels[value]}
        accessibilityState={{ checked: selected }}
        aria-checked={selected}
        onPress={() => setPreferences({ accent: value })}
        {...handlers}
        className="size-12 items-center justify-center rounded-full"
        style={{ backgroundColor: accentColors[value][scheme].accent }}
      >
        {selected && (
          <Appear>
            <Icon icon={IconCheck} size={22} color="onAccent" />
          </Appear>
        )}
      </Pressable>
    </Animated.View>
  );
}
