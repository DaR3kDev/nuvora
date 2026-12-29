import type { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import IconPlus from '@tabler/icons-react-native/IconPlus';
import { useEffect, useState } from 'react';
import {
  type LayoutRectangle,
  Pressable,
  Animated as RNAnimated,
  StyleSheet,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { useDebts } from '~/entities/debt';
import { useScheduledContributions } from '~/entities/pocket';
import { useRecurringList } from '~/entities/recurring';
import { usePreparedMonths } from '~/features/select-month';
import { type TabParams, useAppNavigation } from '~/shared/navigation';
import { useTheme } from '~/shared/theme';
import {
  Icon,
  type IconComponent,
  Pop,
  Press,
  Text,
  usePressScale,
  useScreenSize,
} from '~/shared/ui';

import { openTint, sections } from './sections';

const MARK = { width: 52, height: 28 };

/**
 * On a phone or a tablet, an island over the end of the screen, with the four sections and, between them, the
 * most frequent task: writing down a movement.
 */
export function AppTabBar({ state, navigation, position }: MaterialTopTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { beside, island } = useScreenSize();
  useScheduledContributions();
  // Every movement needs them: kept at hand, its form opens without waiting.
  useAccounts();
  useCategories();
  usePreparedMonths();
  usePreparedLists();
  usePreparedTabs(navigation);
  // Each section is as wide as its name, so the mark has to be told where they are.
  const [places, setPlaces] = useState<Record<string, LayoutRectangle>>({});
  const place = (name: string) => (layout: LayoutRectangle) =>
    setPlaces((known) => ({ ...known, [name]: layout }));
  const centers = state.routes.map(({ name }, index) => {
    const tab = places[name];
    const half = places[index < 2 ? 'left' : 'right'];
    return tab && half ? half.x + tab.x + tab.width / 2 : undefined;
  });
  const buttons = state.routes.map((route, index) => {
    const { label, icon, active } = sections[route.name as keyof TabParams];
    const isFocused = index === state.index;
    const press = () => {
      // Pressing the open tab goes back to the top: its screen listens to this event.
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
    };
    return (
      <TabButton
        key={route.key}
        label={label}
        icon={isFocused ? active : icon}
        isFocused={isFocused}
        onPress={press}
        onPlace={place(route.name)}
      />
    );
  });
  // `AppFrame` shows them.
  if (beside) return null;
  return (
    <View style={[styles.place, { paddingBottom: insets.bottom + island.below }]}>
      <View
        accessibilityRole="tablist"
        style={[
          styles.island,
          {
            height: island.height,
            maxWidth: island.maxWidth,
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        {centers.every((center) => center !== undefined) && (
          <Mark position={position} centers={centers} />
        )}
        <View style={styles.half} onLayout={(event) => place('left')(event.nativeEvent.layout)}>
          {buttons.slice(0, 2)}
        </View>
        <AddButton />
        <View style={styles.half} onLayout={(event) => place('right')(event.nativeEvent.layout)}>
          {buttons.slice(2)}
        </View>
      </View>
    </View>
  );
}

/** Keeps at hand what is one touch away, once what is on screen has had time to load. */
function usePreparedLists() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 2000);
    return () => clearTimeout(timer);
  }, []);
  useDebts(ready);
  useRecurringList(ready);
}

/** Draws the other tabs once the one that opened has been on screen for a moment, one at a time. */
function usePreparedTabs(navigation: MaterialTopTabBarProps['navigation']) {
  useEffect(() => {
    const timers = (
      ['Dashboard', 'Transactions', 'Pockets', 'Accounts'] satisfies (keyof TabParams)[]
    ).map((name, index) => setTimeout(() => navigation.preload(name), 1500 + index * 400));
    return () => timers.forEach(clearTimeout);
  }, [navigation]);
}

type MarkProps = Pick<MaterialTopTabBarProps, 'position'> & { centers: number[] };

/** Behind the icon of the open section. It follows the finger while the screen is swiped. */
function Mark({ position, centers }: MarkProps) {
  const theme = useTheme();
  const { island, roomy } = useScreenSize();
  // The icon and, below it, the name are in the middle of the island.
  const top =
    (island.height - MARK.height - 2 - (roomy ? styles.bigName : styles.name).lineHeight) / 2;
  const translateX = position.interpolate({
    inputRange: centers.map((_, index) => index),
    outputRange: centers.map((center) => center - MARK.width / 2),
    extrapolate: 'clamp',
  });
  return (
    <RNAnimated.View
      style={[
        styles.mark,
        { top, backgroundColor: openTint(theme.accent), transform: [{ translateX }] },
      ]}
    />
  );
}

type TabButtonProps = {
  label: string;
  icon: IconComponent;
  isFocused: boolean;
  onPress: () => void;
  onPlace: (layout: LayoutRectangle) => void;
};

function TabButton({ label, icon, isFocused, onPress, onPlace }: TabButtonProps) {
  const { style, handlers } = usePressScale();
  const theme = useTheme();
  const { roomy } = useScreenSize();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      aria-selected={isFocused}
      onPress={onPress}
      {...handlers}
      onLayout={(event) => onPlace(event.nativeEvent.layout)}
      style={styles.tab}
    >
      <Animated.View style={[styles.item, style]}>
        <Pop active={isFocused} style={styles.icon}>
          <Icon icon={icon} size={roomy ? 24 : 22} color={isFocused ? 'accent' : 'textSecondary'} />
        </Pop>
        <Text
          color="textSecondary"
          numberOfLines={1}
          style={[roomy ? styles.bigName : styles.name, isFocused && { color: theme.accent }]}
          // The places share the width of the phone, whatever the size of its text.
          maxFontSizeMultiplier={1.1}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

function AddButton() {
  const navigation = useAppNavigation();
  const theme = useTheme();
  const { island } = useScreenSize();
  const size = island.height - 16;
  return (
    <Press
      accessibilityLabel="Registrar movimiento"
      onPress={() => navigation.navigate('Transaction', { id: 'new' })}
      style={[styles.add, { width: size, height: size, backgroundColor: theme.accent }]}
    >
      <Icon icon={IconPlus} color="onAccent" />
    </Press>
  );
}

const styles = StyleSheet.create({
  // Over the screen, which goes on behind it and at its sides.
  place: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 10,
    pointerEvents: 'box-none',
  },
  island: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 5,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.16)',
  },
  half: { flex: 1, height: '100%', paddingVertical: 5, flexDirection: 'row' },
  // Each one as wide as its name needs, so the longest fits on a small phone.
  tab: {
    flexGrow: 1,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: { alignItems: 'center', gap: 2 },
  name: { fontSize: 12, lineHeight: 16 },
  bigName: { fontSize: 14, lineHeight: 20 },
  icon: { height: MARK.height, justifyContent: 'center' },
  mark: { position: 'absolute', left: 0, ...MARK, borderRadius: 14 },
  add: {
    marginHorizontal: 4,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
