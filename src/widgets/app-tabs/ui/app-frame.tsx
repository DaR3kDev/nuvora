import {
  CommonActions,
  getFocusedRouteNameFromRoute,
  type NavigationAction,
  StackActions,
  type StackNavigationState,
} from '@react-navigation/native';
import IconPlus from '@tabler/icons-react-native/IconPlus';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, useSession } from '~/entities/session';
import { shortcutLooks } from '~/features/personalize';
import type { RootParams, TabParams } from '~/shared/navigation';
import { type Shortcut, usePreferences } from '~/shared/preferences';
import { useTheme } from '~/shared/theme';
import { Icon, Logo, Press, SideWidth, SlideTo, Text, useScreenSize } from '~/shared/ui';

import { openTint, sections } from './sections';

type Props = {
  state: StackNavigationState<RootParams>;
  navigation: { dispatch: (action: NavigationAction) => void };
  children: ReactNode;
};

type ResetState = Parameters<typeof CommonActions.reset>[0];

/** What is a few touches away on a phone, and has room next to the sections on a computer. */
const links = [
  { name: 'Budgets', look: 'budgets' },
  { name: 'Debts', look: 'debts' },
  { name: 'RecurringList', look: 'recurring' },
  { name: 'Salary', look: 'salary' },
  { name: 'Compare', look: 'compare' },
] satisfies { name: keyof RootParams; look: Shortcut }[];

/** On a computer, the sections stay at the side of every screen. */
export function AppFrame({ state, navigation, children }: Props) {
  const theme = useTheme();
  const { beside } = useScreenSize();
  const base = state.routes.find(({ name }) => name === 'Tabs');
  const top = state.routes[state.index].name;
  const shown = beside && base && top !== 'Welcome';
  // What opens from one of these is still part of it.
  const within = state.routes.find(
    ({ name }) => name === 'Profile' || links.some((link) => link.name === name),
  );
  /** From one to another, without piling them up: going back leads to the section. */
  const change = (name: keyof RootParams) => {
    if (!base || top === name) return;
    navigation.dispatch(
      state.index === 0
        ? StackActions.push(name)
        : CommonActions.reset({ index: 1, routes: [base, { name }] } as ResetState),
    );
  };
  return (
    <View style={[styles.frame, { backgroundColor: theme.background }]}>
      {shown && (
        <SideNav
          current={
            within?.name ?? getFocusedRouteNameFromRoute(base) ?? usePreferences.getState().startTab
          }
          onSection={(screen) => navigation.dispatch(StackActions.popTo('Tabs', { screen }))}
          onAdd={() => {
            if (top !== 'Transaction') {
              navigation.dispatch(StackActions.push('Transaction', { id: 'new' }));
            }
          }}
          onOpen={change}
        />
      )}
      <View style={styles.screen}>{children}</View>
    </View>
  );
}

type SideProps = {
  current: string;
  onSection: (name: keyof TabParams) => void;
  onAdd: () => void;
  onOpen: (name: keyof RootParams) => void;
};

/** An island, like the one at the end of the screen on the others. */
function SideNav({ current, onSection, onAdd, onOpen }: SideProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useSession();
  /** How far down each one is, for the mark behind the open one. */
  const [rows, setRows] = useState<Record<string, number>>({});
  const placeOf = (name: string) => (y: number) => setRows((known) => ({ ...known, [name]: y }));
  return (
    <View
      style={{
        width: SideWidth + insets.left,
        paddingLeft: insets.left + GAP,
        paddingTop: insets.top + GAP,
        paddingBottom: insets.bottom + GAP,
      }}
    >
      <View
        accessibilityRole="tablist"
        style={[styles.island, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <View className={`h-12 flex-row items-center gap-3 px-3`}>
          <Logo size={30} />
          <Text variant="heading">Nuvora</Text>
        </View>
        <Press
          accessibilityLabel="Registrar movimiento"
          onPress={onAdd}
          className={`h-12 flex-row items-center gap-3 rounded-2xl px-3 hover:opacity-90 active:opacity-80`}
          style={{ backgroundColor: theme.accent }}
        >
          <Icon icon={IconPlus} size={24} color="onAccent" />
          <Text
            variant="strong"
            numberOfLines={1}
            className="shrink"
            style={{ color: theme.onAccent }}
          >
            Registrar
          </Text>
        </Press>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.items}
          showsVerticalScrollIndicator={false}
        >
          <SlideTo
            y={rows[current]}
            className="absolute inset-x-0 top-0 h-11 rounded-2xl"
            style={{ backgroundColor: openTint(theme.accent) }}
          />
          {(Object.keys(sections) as (keyof TabParams)[]).map((name) => {
            const { label, icon, active } = sections[name];
            const selected = name === current;
            return (
              <SideItem
                key={name}
                label={label}
                selected={selected}
                onPress={() => onSection(name)}
                onPlace={placeOf(name)}
              >
                <Icon
                  icon={selected ? active : icon}
                  size={24}
                  color={selected ? 'accent' : 'textSecondary'}
                />
              </SideItem>
            );
          })}
          <Text variant="small" color="textSecondary" className="px-3 pt-5 pb-1">
            Tu plan
          </Text>
          {links.map(({ name, look }) => (
            <SideItem
              key={name}
              label={shortcutLooks[look].label}
              selected={name === current}
              onPress={() => onOpen(name)}
              onPlace={placeOf(name)}
            >
              <Icon
                icon={shortcutLooks[look].icon}
                size={24}
                color={name === current ? 'accent' : 'textSecondary'}
              />
            </SideItem>
          ))}
        </ScrollView>
        {user && (
          <SideItem
            label="Perfil"
            detail={user.name}
            selected={current === 'Profile'}
            onPress={() => onOpen('Profile')}
          >
            <Avatar name={user.name} image={user.image} size={32} />
          </SideItem>
        )}
      </View>
    </View>
  );
}

type ItemProps = {
  label: string;
  /** Under the name. */
  detail?: string;
  selected: boolean;
  onPress: () => void;
  /** For one that shares the mark with the others. Without it, it has its own. */
  onPlace?: (y: number) => void;
  /** Its icon. */
  children: ReactNode;
};

function SideItem({ label, detail, selected, onPress, onPlace, children }: ItemProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      aria-selected={selected}
      onPress={onPress}
      className={`rounded-2xl ${selected ? '' : 'hover:bg-secondary active:bg-secondary'} min-h-11 flex-row items-center gap-3 px-3 ${detail ? 'py-2' : ''}`}
      onLayout={onPlace && ((event) => onPlace(event.nativeEvent.layout.y))}
      style={selected && !onPlace && { backgroundColor: openTint(theme.accent) }}
    >
      {children}
      <View className="shrink">
        <Text
          color={selected ? 'text' : 'textSecondary'}
          numberOfLines={1}
          style={selected && { color: theme.accent }}
        >
          {label}
        </Text>
        {detail && (
          <Text variant="small" color="textSecondary" numberOfLines={1}>
            {detail}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

/** Between the island and the edges of the window. */
const GAP = 12;

const styles = StyleSheet.create({
  frame: { flex: 1, flexDirection: 'row' },
  screen: { flex: 1, minWidth: 0 },
  island: {
    flex: 1,
    gap: 12,
    padding: 8,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  scroll: { flex: 1 },
  items: { gap: 4 },
});
