import type { NativeStackHeaderProps } from '@react-navigation/native-stack';
import IconArrowLeft from '@tabler/icons-react-native/IconArrowLeft';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isWideScreen } from '~/shared/navigation';
import { MaxContentWidth } from '~/shared/theme';
import { IconButton, Text, useScreenSize } from '~/shared/ui';

/** The header with more room than on a phone: as wide as what is below, so the title is over it. */
export function ScreenHeader({ navigation, route, options, back }: NativeStackHeaderProps) {
  const insets = useSafeAreaInsets();
  const { wideWidth } = useScreenSize();
  return (
    <View className="bg-background" style={{ paddingTop: insets.top }}>
      <View
        className="min-h-16 w-full flex-row items-center gap-1 self-center px-5"
        style={{ maxWidth: isWideScreen(route.name) ? wideWidth : MaxContentWidth }}
      >
        {back && (
          <View className="-ml-3">
            <IconButton label="Volver" icon={IconArrowLeft} onPress={navigation.goBack} />
          </View>
        )}
        <Text variant="heading" accessibilityRole="header" numberOfLines={1} className="flex-1">
          {options.title}
        </Text>
        <View className="-mr-3">{options.headerRight?.({ canGoBack: Boolean(back) })}</View>
      </View>
    </View>
  );
}
