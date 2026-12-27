import { useHeaderHeight } from '@react-navigation/elements';
import { useScrollToTop } from '@react-navigation/native';
import {
  type ComponentRef,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useRef,
} from 'react';
import { FlatList, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaxContentWidth, Spacing, TabBar, useTheme } from '../theme';
import { Appear } from './motion';
import { Text } from './text';

const TAB_GAP = 40;
const FORM_GAP = 28;

/** Space between the parts of the screen around. */
const Gap = createContext(0);

/**
 * What a screen shows once its data arrives. It fades in after the spinner, and not at all when the
 * data was there from the start. With another `key`, it does it again.
 */
export function Loaded({ children }: { children: ReactNode }) {
  return <Appear style={{ gap: useContext(Gap) }}>{children}</Appear>;
}

type BodyProps = { gap: number; children: ReactNode };

function Body({ gap, children }: BodyProps) {
  return (
    <Gap value={gap}>
      <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>
    </Gap>
  );
}

type TabProps = {
  title: string;
  leading?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
};

function TabHeader({ title, leading, action }: Omit<TabProps, 'children'>) {
  return (
    <View style={styles.header}>
      {leading}
      <Text variant="title" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {action}
    </View>
  );
}

/** The insets of a tab. The top one stays out of the scroll: content never goes under the clock. */
function useTabStyles() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return {
    screen: [styles.fill, { backgroundColor: theme.background, paddingTop: insets.top }],
    bottom: { paddingBottom: TabBar.bottom(insets.bottom) + TabBar.height + Spacing.four },
  };
}

/** Scrollable tab screen with a title and an optional action next to it. */
export function TabScreen({ children, ...header }: TabProps) {
  const { screen, bottom } = useTabStyles();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // Pressing the tab that is already open goes back to the top.
  useScrollToTop(scroll);
  return (
    <View style={screen}>
      <ScrollView
        ref={scroll}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[styles.content, styles.tabContent, bottom]}
      >
        <TabHeader {...header} />
        <Body gap={TAB_GAP}>{children}</Body>
      </ScrollView>
    </View>
  );
}

type TabListProps<T> = TabProps & { items: T[]; renderItem: (item: T) => ReactElement };

/** Like `TabScreen`, with a long list after its children. Draws only what is near the screen. */
export function TabListScreen<T extends { key: string }>({
  items,
  renderItem,
  children,
  ...header
}: TabListProps<T>) {
  const { screen, bottom } = useTabStyles();
  const scroll = useRef<FlatList<T>>(null);
  useScrollToTop(scroll);
  return (
    <View style={screen}>
      <FlatList
        ref={scroll}
        data={items}
        renderItem={({ item }) => renderItem(item)}
        ListHeaderComponent={
          <View style={[styles.tabContent, styles.listHeader]}>
            <TabHeader {...header} />
            <Body gap={TAB_GAP}>{children}</Body>
          </View>
        }
        initialNumToRender={6}
        windowSize={7}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[styles.content, styles.list, bottom]}
      />
    </View>
  );
}

/** Scrollable body for a form shown under a navigation header. */
export function FormScreen({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView
      style={[styles.fill, { backgroundColor: theme.background }]}
      // Android needs it too: the app draws edge to edge, so the keyboard covers the window.
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          styles.formContent,
          { paddingBottom: insets.bottom + Spacing.four },
        ]}
      >
        <Body gap={FORM_GAP}>{children}</Body>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: Spacing.three,
  },
  tabContent: { gap: TAB_GAP },
  list: { gap: Spacing.four },
  // Together with the gap of the list, as far as the sections of the other tabs.
  listHeader: { marginBottom: Spacing.three },
  formContent: { gap: FORM_GAP },
  // As tall as a button, so the title sits at the same height on every tab.
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  title: { flex: 1 },
});
