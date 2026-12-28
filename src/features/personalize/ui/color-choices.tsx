import IconCheck from '@tabler/icons-react-native/IconCheck';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { type Accent, accents } from '~/shared/preferences';
import { accentColors, useColorScheme } from '~/shared/theme';
import { Appear, Pop, Text, usePressScale } from '~/shared/ui';

const labels: Record<Accent, string> = {
  violet: 'Violeta',
  blue: 'Azul',
  teal: 'Turquesa',
  olive: 'Oliva',
  amber: 'Ámbar',
  orange: 'Naranja',
  pink: 'Fucsia',
  graphite: 'Grafito',
};

type Props = { value?: Accent; onChange: (color: Accent) => void };

export function ColorChoices({ value, onChange }: Props) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Color" className="flex-row flex-wrap">
      {accents.map((color) => (
        <View key={color} className="w-1/4 items-center gap-1 py-2">
          <Swatch color={color} selected={color === value} onPress={() => onChange(color)} />
          <Text
            aria-hidden
            variant="small"
            color={color === value ? 'text' : 'textSecondary'}
            numberOfLines={1}
          >
            {labels[color]}
          </Text>
        </View>
      ))}
    </View>
  );
}

type SwatchProps = { color: Accent; selected: boolean; onPress: () => void };

function Swatch({ color, selected, onPress }: SwatchProps) {
  const { accent, onAccent } = accentColors[color][useColorScheme()];
  const { style, handlers } = usePressScale();
  return (
    <Animated.View style={style}>
      <Pop active={selected} from={0.88}>
        <Pressable
          accessibilityRole="radio"
          accessibilityLabel={labels[color]}
          accessibilityState={{ checked: selected }}
          aria-checked={selected}
          onPress={onPress}
          {...handlers}
          className="size-12 items-center justify-center rounded-full"
          style={{ backgroundColor: accent }}
        >
          {selected && (
            <Appear>
              <IconCheck size={22} color={onAccent} strokeWidth={1.6} />
            </Appear>
          )}
        </Pressable>
      </Pop>
    </Animated.View>
  );
}
