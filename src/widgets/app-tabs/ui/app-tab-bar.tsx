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
import { Fragment, useEffect } from 'react';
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
import { useScheduledContributions } from '~/entities/pocket';
import { usePreparedMonths } from '~/features/select-month';
import { type TabParams, useAppNavigation } from '~/shared/navigation';
import { Spacing, TabBar, useTheme } from '~/shared/theme';
import { Icon, type IconComponent, Pop, usePressScale } from '~/shared/ui';

const MAX_WIDTH = 420;
const PADDING = Spacing.two;
const MARK = 44;

/** The bar shows just the icons. The labels are only read by screen readers. */
const tabs: Record<keyof TabParams, { label: string; icon: IconComponent; active: IconComponent }> =
  {
    Dashboard: { label: 'Inicio', icon: IconHome, active: IconHomeFilled },
    Transactions: { label: 'Movimientos', icon: IconReceipt, active: IconReceiptFilled },
    Pockets: { label: 'Cajitas', icon: IconPig, active: IconPigFilled },
    Accounts: { label: 'Cuentas', icon: IconCreditCard, active: IconCreditCardFilled },
  };

/**
 * A capsule that floats over the content, with the four sections and, between them, the most
 * frequent task: writing down a movement.
 */
export function AppTabBar({ state, navigation, position }: MaterialTopTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const width = Math.min(window.width - Spacing.three * 2, MAX_WIDTH);
  const slot = (width - PADDING * 2 - StyleSheet.hairlineWidth * 2) / (state.routes.length + 1);
  useScheduledContributions();
  // Every movement needs them: kept at hand, its form opens without waiting.
  useAccounts();
  useCategories();
  usePreparedMonths();
  usePreparedTabs(navigation);
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          width,
          left: (window.width - width) / 2,
          bottom: TabBar.bottom(insets.bottom),
          backgroundColor: theme.floating,
          borderColor: theme.border,
        },
      ]}
    >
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
  );
}

/** Draws the other tabs once the first one has been on screen for a moment, one at a time. */
function usePreparedTabs(navigation: MaterialTopTabBarProps['navigation']) {
  useEffect(() => {
    const timers = (['Transactions', 'Pockets', 'Accounts'] satisfies (keyof TabParams)[]).map(
      (name, index) => setTimeout(() => navigation.preload(name), 1500 + index * 400),
    );
    return () => timers.forEach(clearTimeout);
  }, [navigation]);
}

type MarkProps = Pick<MaterialTopTabBarProps, 'position'> & { count: number; slot: number };

/** The circle behind the open section. It follows the finger while the screen is swiped. */
function Mark({ position, count, slot }: MarkProps) {
  const theme = useTheme();
  const places = Array.from({ length: count }, (_, index) => index);
  const translateX = position.interpolate({
    inputRange: places,
    // The add button takes the place in the middle.
    outputRange: places.map(
      (index) => PADDING + (index < count / 2 ? index : index + 1) * slot + (slot - MARK) / 2,
    ),
  });
  return (
    <RNAnimated.View
      style={[styles.mark, { backgroundColor: theme.border, transform: [{ translateX }] }]}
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
      <Animated.View style={style}>
        <Pop active={isFocused}>
          <Icon icon={icon} size={24} color={isFocused ? 'text' : 'textSecondary'} />
        </Pop>
      </Animated.View>
    </Pressable>
  );
}

function AddButton() {
  const navigation = useAppNavigation();
  const theme = useTheme();
  const { style, handlers } = usePressScale();
  return (
    <Animated.View style={[styles.tab, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Registrar movimiento"
        onPress={() => navigation.navigate('Transaction', { id: 'new' })}
        {...handlers}
        style={[styles.add, { backgroundColor: theme.accent }]}
      >
        <Icon icon={IconPlus} color="onAccent" />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    flexDirection: 'row',
    height: TabBar.height,
    paddingHorizontal: PADDING,
    alignItems: 'center',
    borderRadius: TabBar.height / 2,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
  },
  mark: { position: 'absolute', left: 0, width: MARK, height: MARK, borderRadius: MARK / 2 },
  tab: { flex: 1, height: TabBar.height, alignItems: 'center', justifyContent: 'center' },
  add: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
