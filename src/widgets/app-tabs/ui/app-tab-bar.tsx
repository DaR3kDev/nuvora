import type { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import IconCreditCard from '@tabler/icons-react-native/IconCreditCard';
import IconCreditCardFilled from '@tabler/icons-react-native/IconCreditCardFilled';
import IconHome from '@tabler/icons-react-native/IconHome';
import IconHomeFilled from '@tabler/icons-react-native/IconHomeFilled';
import IconPig from '@tabler/icons-react-native/IconPig';
import IconPigFilled from '@tabler/icons-react-native/IconPigFilled';
import IconPlus from '@tabler/icons-react-native/IconPlus';
import IconReceipt from '@tabler/icons-react-native/IconReceipt';
import IconReceiptFilled from '@tabler/icons-react-native/IconReceiptFilled';
import { Fragment, useEffect, useState } from 'react';
import {
  Pressable,
  Animated as RNAnimated,
  StyleSheet,
  useWindowDimensions,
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
import { Icon, type IconComponent, Pop, Press, Text, usePressScale } from '~/shared/ui';

const HEIGHT = 64;
/** On a wide window the sections stay near each other. */
const MAX_WIDTH = 480;
const MARK = 56;

const tabs: Record<keyof TabParams, { label: string; icon: IconComponent; active: IconComponent }> =
  {
    Dashboard: { label: 'Inicio', icon: IconHome, active: IconHomeFilled },
    Transactions: { label: 'Movimientos', icon: IconReceipt, active: IconReceiptFilled },
    Pockets: { label: 'Cajitas', icon: IconPig, active: IconPigFilled },
    Accounts: { label: 'Cuentas', icon: IconCreditCard, active: IconCreditCardFilled },
  };

/**
 * At the end of the screen, below the content, with the four sections and, between them, the most
 * frequent task: writing down a movement.
 */
export function AppTabBar({ state, navigation, position }: MaterialTopTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const width = Math.min(window.width, MAX_WIDTH);
  const slot = width / (state.routes.length + 1);
  useScheduledContributions();
  // Every movement needs them: kept at hand, its form opens without waiting.
  useAccounts();
  useCategories();
  usePreparedMonths();
  usePreparedLists();
  usePreparedTabs(navigation);
  return (
    <View
      style={[
        styles.bar,
        {
          paddingBottom: insets.bottom,
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}
    >
      <View accessibilityRole="tablist" style={[styles.tabs, { width }]}>
        <Mark position={position} count={state.routes.length} slot={slot} />
        {state.routes.map((route, index) => {
          const { label, icon, active } = tabs[route.name as keyof TabParams];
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
            <Fragment key={route.key}>
              {index === state.routes.length / 2 && <AddButton />}
              <TabButton
                label={label}
                icon={isFocused ? active : icon}
                isFocused={isFocused}
                onPress={press}
              />
            </Fragment>
          );
        })}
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

type MarkProps = Pick<MaterialTopTabBarProps, 'position'> & { count: number; slot: number };

/** The mark behind the icon of the open section. It follows the finger while the screen is swiped. */
function Mark({ position, count, slot }: MarkProps) {
  const theme = useTheme();
  const places = Array.from({ length: count }, (_, index) => index);
  const translateX = position.interpolate({
    inputRange: places,
    // The add button takes the place in the middle.
    outputRange: places.map(
      (index) => (index < count / 2 ? index : index + 1) * slot + (slot - MARK) / 2,
    ),
  });
  return (
    <RNAnimated.View
      style={[styles.mark, { backgroundColor: theme.raised, transform: [{ translateX }] }]}
    />
  );
}

type TabButtonProps = {
  label: string;
  icon: IconComponent;
  isFocused: boolean;
  onPress: () => void;
};

function TabButton({ label, icon, isFocused, onPress }: TabButtonProps) {
  const { style, handlers } = usePressScale();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      aria-selected={isFocused}
      onPress={onPress}
      {...handlers}
      style={styles.tab}
    >
      <Animated.View style={[styles.item, style]}>
        <Pop active={isFocused} style={styles.icon}>
          <Icon icon={icon} size={24} color={isFocused ? 'text' : 'textSecondary'} />
        </Pop>
        <Text
          color={isFocused ? 'text' : 'textSecondary'}
          numberOfLines={1}
          // The five places share the width of the phone, whatever the size of its text.
          maxFontSizeMultiplier={1.1}
          className="text-xs leading-4"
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
  return (
    <Press
      boxStyle={styles.tab}
      accessibilityLabel="Registrar movimiento"
      onPress={() => navigation.navigate('Transaction', { id: 'new' })}
      style={[styles.add, { backgroundColor: theme.accent }]}
    >
      <Icon icon={IconPlus} color="onAccent" />
    </Press>
  );
}

const styles = StyleSheet.create({
  bar: { alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  tabs: { flexDirection: 'row', height: HEIGHT },
  mark: { position: 'absolute', left: 0, top: 6, width: MARK, height: 32, borderRadius: 16 },
  tab: { flex: 1, height: HEIGHT, alignItems: 'center', justifyContent: 'center' },
  item: { height: HEIGHT, alignItems: 'center', paddingTop: 6, gap: 2 },
  icon: { height: 32, justifyContent: 'center' },
  add: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
