import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';

import { View } from 'react-native';

import { useSession } from '~/entities/session';
import { queryClient } from '~/shared/api';
import { useColorScheme, useTheme } from '~/shared/theme';
import { GluestackProvider } from '~/shared/ui';
import { HomeWidgetsSync } from '~/widgets/home-screen';
import { LockGate } from '~/widgets/lock-gate';

// Keeps the tabs underneath when a form is opened directly by URL.
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const theme = useTheme();
  const { user, isPending } = useSession();
  // Until the saved session is read, neither the app nor the sign-in screen is the right one.
  if (isPending) return <View style={{ flex: 1, backgroundColor: theme.background }} />;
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
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navigationTheme}>
        <HomeWidgetsSync />
        <LockGate>
          <GluestackProvider>
            <Stack
              screenOptions={{
                headerShadowVisible: false,
                headerTitleStyle: { fontSize: 18, fontWeight: '500' },
                headerStyle: { backgroundColor: theme.background },
              }}
            >
              <Stack.Protected guard={user !== null}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Nuvora' }} />
                <Stack.Screen name="transaction/[id]" options={{ presentation: 'modal' }} />
                <Stack.Screen name="account/[id]" options={{ presentation: 'modal' }} />
                <Stack.Screen name="categories" />
                <Stack.Screen name="category/[id]" options={{ presentation: 'modal' }} />
                <Stack.Screen name="pocket/[id]" />
                <Stack.Screen name="pocket/edit/[id]" options={{ presentation: 'modal' }} />
                <Stack.Screen name="pocket/move/[id]" options={{ presentation: 'modal' }} />
                <Stack.Screen name="salary/index" />
                <Stack.Screen name="salary/edit" options={{ presentation: 'modal' }} />
                <Stack.Screen name="profile" />
                <Stack.Screen name="security" />
                <Stack.Screen name="widgets" />
              </Stack.Protected>
              <Stack.Protected guard={user === null}>
                <Stack.Screen name="sign-in" options={{ headerShown: false, title: 'Entrar' }} />
              </Stack.Protected>
            </Stack>
          </GluestackProvider>
        </LockGate>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
