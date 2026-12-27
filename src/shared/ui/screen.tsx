import { useScrollToTop } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { type ComponentRef, type ReactNode, useRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaxContentWidth, Spacing, TabBar, useTheme } from '../theme';
import { Text } from './text';

/** Scrollable tab screen with a title and an optional action next to it. */
export function TabScreen({
  title,
  leading,
  action,
  children,
}: {
  title: string;
  leading?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // Pressing the tab that is already open goes back to the top.
  useScrollToTop(scroll);
  return (
    // The inset stays out of the scroll, so content never slides under the clock.
    <View style={[styles.fill, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScrollView
        ref={scroll}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.content,
          styles.tabContent,
          { paddingBottom: TabBar.bottom(insets.bottom) + TabBar.height + Spacing.four },
        ]}
      >
        <View style={styles.header}>
          {leading}
          <Text variant="title" accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {action}
        </View>
        {children}
      </ScrollView>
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
        {children}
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
  tabContent: { gap: 40 },
  formContent: { gap: 28 },
  // As tall as a button, so the title sits at the same height on every tab.
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  title: { flex: 1 },
});
