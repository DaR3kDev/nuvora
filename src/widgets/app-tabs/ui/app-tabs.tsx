import IconCreditCard from '@tabler/icons-react-native/IconCreditCard';
import IconCreditCardFilled from '@tabler/icons-react-native/IconCreditCardFilled';
import IconHome from '@tabler/icons-react-native/IconHome';
import IconHomeFilled from '@tabler/icons-react-native/IconHomeFilled';
import IconPig from '@tabler/icons-react-native/IconPig';
import IconPigFilled from '@tabler/icons-react-native/IconPigFilled';
import IconPlus from '@tabler/icons-react-native/IconPlus';
import IconReceipt from '@tabler/icons-react-native/IconReceipt';
import IconReceiptFilled from '@tabler/icons-react-native/IconReceiptFilled';
import { router } from 'expo-router';
import { TabList, TabSlot, Tabs, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccounts } from '~/entities/account';
import { useCategories } from '~/entities/category';
import { useScheduledContributions } from '~/entities/pocket';
import { Spacing, TabBar, useTheme } from '~/shared/theme';
import { Icon, type IconComponent } from '~/shared/ui';

const MAX_WIDTH = 420;

/**
 * A capsule that floats over the content, with the four sections and, between them, the most
 * frequent task: writing down a movement.
 */
export function AppTabs() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const width = Math.min(window.width - Spacing.three * 2, MAX_WIDTH);
  useScheduledContributions();
  // Every movement needs them: kept at hand, its form opens without waiting.
  useAccounts();
  useCategories();
  return (
    <Tabs style={[styles.tabs, { backgroundColor: theme.background }]}>
      <TabSlot style={styles.slot} />
      <TabList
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
        <TabTrigger name="index" href="/" asChild>
          <TabButton label="Inicio" icon={IconHome} activeIcon={IconHomeFilled} />
        </TabTrigger>
        <TabTrigger name="transactions" href="/transactions" asChild>
          <TabButton label="Movimientos" icon={IconReceipt} activeIcon={IconReceiptFilled} />
        </TabTrigger>
        <AddButton />
        <TabTrigger name="pockets" href="/pockets" asChild>
          <TabButton label="Cajitas" icon={IconPig} activeIcon={IconPigFilled} />
        </TabTrigger>
        <TabTrigger name="accounts" href="/accounts" asChild>
          <TabButton label="Cuentas" icon={IconCreditCard} activeIcon={IconCreditCardFilled} />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'children'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    /** Only read by screen readers: the bar shows just the icons. */
    label: string;
    icon: IconComponent;
    activeIcon: IconComponent;
  };

function TabButton({ label, icon, activeIcon, isFocused, ...props }: TabButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      aria-selected={isFocused}
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
    >
      <Icon
        icon={isFocused ? activeIcon : icon}
        size={24}
        color={isFocused ? 'text' : 'textSecondary'}
      />
    </Pressable>
  );
}

function AddButton() {
  const theme = useTheme();
  return (
    <View style={styles.tab}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Registrar movimiento"
        onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: 'new' } })}
        style={({ pressed }) => [
          styles.add,
          { backgroundColor: theme.accent },
          pressed && styles.pressed,
        ]}
      >
        <Icon icon={IconPlus} color="onAccent" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flex: 1 },
  slot: { flex: 1 },
  bar: {
    position: 'absolute',
    height: TabBar.height,
    paddingHorizontal: Spacing.two,
    alignItems: 'center',
    borderRadius: TabBar.height / 2,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
  },
  tab: { flex: 1, height: TabBar.height, alignItems: 'center', justifyContent: 'center' },
  add: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
});
