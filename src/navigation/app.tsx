import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useLayoutEffect, useState } from 'react';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { forgetCode, useSession } from '~/entities/session';
import { DataCopy, queryClient } from '~/shared/api';
import { deleteExport } from '~/shared/export-file';
import { setPreferences, usePreferences } from '~/shared/preferences';
import { useColorScheme, useTheme } from '~/shared/theme';
import { GluestackProvider, Toaster } from '~/shared/ui';
import { HomeWidgetsSync } from '~/widgets/home-screen';
import { LockGate } from '~/widgets/lock-gate';
import { OutboxSync } from '~/widgets/outbox';
import { RemindersSync } from '~/widgets/reminders';

import { linking } from './linking';
import { RootStack } from './root-stack';

// The logo stays until the first screen is ready, so there is no blank one in between.
SplashScreen.preventAutoHideAsync();

export function App() {
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const theme = useTheme();
  const { user, isPending } = useSession();
  // The phone's window shows between two screens while they move, and by itself it is white.
  useLayoutEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.background);
  }, [theme.background]);
  const signedOut = !isPending && !user;
  // Here and not in the button to sign out: a session also expires, or is closed from another device.
  useEffect(() => {
    if (!signedOut) return;
    queryClient.clear();
    deleteExport();
    forgetCode();
  }, [signedOut]);
  // Who already uses the app does not need the welcome, not even after signing out.
  const signedIn = Boolean(user);
  useEffect(() => {
    if (signedIn && !usePreferences.getState().welcomeSeen) setPreferences({ welcomeSeen: true });
  }, [signedIn]);
  // Until the saved session is read, neither the app nor the sign-in screen is the right one. Only
  // the first time: reading it again would erase what the screen of a signed out user is showing.
  const [opened, setOpened] = useState(false);
  if (!isPending && !opened) setOpened(true);
  if (!opened) return null;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.accent,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
    },
  };
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style="auto" />
      <QueryClientProvider client={queryClient}>
        <DataCopy userId={user?.id ?? null}>
          <HomeWidgetsSync />
          <RemindersSync />
          <OutboxSync />
          <LockGate>
            <GluestackProvider>
              <NavigationContainer
                linking={linking}
                theme={navigationTheme}
                onReady={() => SplashScreen.hide()}
              >
                <RootStack />
              </NavigationContainer>
            </GluestackProvider>
          </LockGate>
          {/* Over the lock screen too: closing the session from there can fail. */}
          <Toaster />
        </DataCopy>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
