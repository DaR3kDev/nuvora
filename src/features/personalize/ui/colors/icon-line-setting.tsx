import IconHome from '@tabler/icons-react-native/IconHome';
import IconPig from '@tabler/icons-react-native/IconPig';
import IconShoppingCart from '@tabler/icons-react-native/IconShoppingCart';
import { View } from 'react-native';

import { type IconLine, iconLines, setPreferences, usePreferences } from '~/shared/preferences';
import { Icon, Press, Text } from '~/shared/ui';

const labels: Record<IconLine, string> = { thin: 'Finos', normal: 'Normales', thick: 'Gruesos' };
const samples = [IconHome, IconShoppingCart, IconPig];

export function IconLineSetting() {
  const chosen = usePreferences((preferences) => preferences.iconLine);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Iconos" className="flex-row gap-2">
      {iconLines.map((line) => (
        <Press
          key={line}
          boxStyle={{ flex: 1 }}
          accessibilityLabel={labels[line]}
          checked={line === chosen}
          onPress={() => setPreferences({ iconLine: line })}
          className={`items-center gap-2 rounded-2xl border bg-popover pt-4 pb-3 ${line === chosen ? 'border-foreground' : 'border-popover'}`}
        >
          <View className="flex-row gap-1.5">
            {samples.map((icon, index) => (
              <Icon key={labels[iconLines[index]]} icon={icon} line={line} size={22} />
            ))}
          </View>
          <Text
            variant="small"
            color={line === chosen ? 'text' : 'textSecondary'}
            numberOfLines={1}
          >
            {labels[line]}
          </Text>
        </Press>
      ))}
    </View>
  );
}
