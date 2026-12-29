import { useHeaderHeight } from '@react-navigation/elements';
import { useIsFocused, useRoute, useScrollToTop } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import {
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  useContext,
  useRef,
  useState,
} from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isWideScreen } from '../../navigation';
import { MaxContentWidth, Spacing, useTheme } from '../../theme';
import { type MainAction, MainActionBar, MainActionSlot } from '../actions/main-action';
import { Appear, Revealed, ScreenIn } from '../motion';
import { Text } from '../text/text';
import { Gap } from './gap';
import { useScreenSize } from './screen-size';

const TAB_GAP = 32;
/** The title belongs to what comes right after it. */
const HEADER_GAP = 20;
const HEADER_HEIGHT = 48;
const FORM_GAP = 28;
const ASIDE_WIDTH = 320;
const PADDING = 20;

/**
 * What a screen shows once its data arrives. It fades in after the outline, and not at all when the
 * data was there from the start. With another `key`, it does it again.
 */
export function Loaded({ children }: { children: ReactNode }) {
  return <Appear style={{ gap: useContext(Gap) }}>{children}</Appear>;
}

type BodyProps = { gap: number; children: ReactNode };

function Body({ gap, children }: BodyProps) {
  return (
    <Gap value={gap}>
      <LayoutAnimationConfig skipEntering skipExiting>
        {children}
      </LayoutAnimationConfig>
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

/** Pulling down asks again for everything on screen. A failure is told by `StaleNotice`. */
function useRefresh() {
  const theme = useTheme();
  const client = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  // A browser has its own way to load a page again.
  if (Platform.OS === 'web') return undefined;
  const refresh = async () => {
    setRefreshing(true);
    await client.refetchQueries({ type: 'active' });
    setRefreshing(false);
  };
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={refresh}
      tintColor={theme.textSecondary}
      colors={[theme.accent]}
      progressBackgroundColor={theme.surface}
    />
  );
}

/** For the screens with cards or columns. */
function useWideStyle() {
  return { maxWidth: useScreenSize().wideWidth };
}

/** Except on a computer, the sections are over the end of the screen: the last thing stops above them. */
function useEndStyle() {
  const insets = useSafeAreaInsets();
  const { beside, island } = useScreenSize();
  if (beside) return styles.end;
  return { paddingBottom: insets.bottom + island.below + island.height + Spacing.four };
}

/** The top inset stays out of the scroll: content never goes under the clock. */
function useTabStyle() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return [styles.fill, { backgroundColor: theme.background, paddingTop: insets.top }];
}

/** On a phone one section slides after another. On a computer they are not in a line: it fades in. */
function TabFrame({ children }: { children: ReactNode }) {
  const { beside } = useScreenSize();
  const focused = useIsFocused();
  return (
    <View style={useTabStyle()}>
      <Revealed active={focused || !beside} style={styles.fill}>
        {children}
      </Revealed>
    </View>
  );
}

/** Scrollable tab screen with a title and an optional action next to it. */
export function TabScreen({ children, ...header }: TabProps) {
  const wide = useWideStyle();
  const end = useEndStyle();
  const refreshControl = useRefresh();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // Pressing the tab that is already open goes back to the top.
  useScrollToTop(scroll);
  return (
    <TabFrame>
      <ScrollView
        ref={scroll}
        refreshControl={refreshControl}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[styles.content, wide, styles.tabContent, end]}
      >
        <TabHeader {...header} />
        <Body gap={TAB_GAP}>{children}</Body>
      </ScrollView>
    </TabFrame>
  );
}

type TabListProps<T> = TabProps & {
  items: T[];
  renderItem: (item: T) => ReactElement;
  /** Always in sight next to the list. Only for a window with columns. */
  aside?: ReactNode;
};

/** Like `TabScreen`, with a long list after its children. Draws only what is near the screen. */
export function TabListScreen<T extends { key: string }>({
  items,
  renderItem,
  aside,
  children,
  ...header
}: TabListProps<T>) {
  const wide = useWideStyle();
  const end = useEndStyle();
  const refreshControl = useRefresh();
  const scroll = useRef<FlatList<T>>(null);
  useScrollToTop(scroll);
  return (
    <TabFrame>
      {aside && (
        <View style={[styles.asidePlace, { top: ASIDE_TOP }]}>
          <View style={[styles.asideRow, wide]}>
            <View style={styles.aside}>{aside}</View>
          </View>
        </View>
      )}
      <FlatList
        ref={scroll}
        refreshControl={refreshControl}
        data={items}
        renderItem={({ item }) => renderItem(item)}
        ListHeaderComponent={
          <View style={styles.tabContent}>
            <TabHeader {...header} />
            <Body gap={TAB_GAP}>{children}</Body>
          </View>
        }
        initialNumToRender={6}
        windowSize={7}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.content,
          wide,
          styles.list,
          end,
          aside ? styles.besideAside : null,
        ]}
      />
    </TabFrame>
  );
}

/**
 * Scrollable body for a form shown under a navigation header, with its main action below. Narrow,
 * because fields and long texts are easier to follow, except for the ones in `isWideScreen`.
 */
export function FormScreen({ children }: { children: ReactNode }) {
  const wide = isWideScreen(useRoute().name);
  const wideStyle = useWideStyle();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const [action, setAction] = useState<MainAction | null>(null);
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
          wide && wideStyle,
          styles.formContent,
          { paddingBottom: (action ? 0 : insets.bottom) + Spacing.four },
        ]}
      >
        <MainActionSlot value={setAction}>
          <ScreenIn style={styles.formContent}>
            <Body gap={FORM_GAP}>{children}</Body>
          </ScreenIn>
        </MainActionSlot>
      </ScrollView>
      {action && <MainActionBar {...action} />}
    </KeyboardAvoidingView>
  );
}

/** Next to the first thing after the title. */
const ASIDE_TOP = Spacing.three + HEADER_HEIGHT + HEADER_GAP;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: PADDING,
    paddingVertical: Spacing.three,
  },
  tabContent: { gap: HEADER_GAP },
  end: { paddingBottom: Spacing.five },
  list: { gap: Spacing.four },
  formContent: { gap: FORM_GAP },
  // As tall as a button, so the title sits at the same height on every tab.
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: HEADER_HEIGHT },
  title: { flex: 1 },
  asidePlace: { position: 'absolute', left: 0, right: 0, zIndex: 1, pointerEvents: 'box-none' },
  asideRow: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: PADDING,
    pointerEvents: 'box-none',
  },
  aside: { width: ASIDE_WIDTH, alignSelf: 'flex-end' },
  besideAside: { paddingRight: PADDING + ASIDE_WIDTH + 40 },
});
