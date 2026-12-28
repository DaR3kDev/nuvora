import { useRecoveryStore, useSession } from '~/entities/session';
import { KeepCodePage } from '~/pages/recovery-code';
import { SignInPage } from '~/pages/sign-in';
import { usePreferences } from '~/shared/preferences';
import { useTheme } from '~/shared/theme';

import { detailScreens, welcomeScreen } from './detail-screens';
import { editorScreens } from './editor-screens';
import { Stack } from './stack';
import { Tabs } from './tabs';

/** All the screens, apart from the tabs. */
export function RootStack() {
  const theme = useTheme();
  const { user } = useSession();
  const keepingCode = useRecoveryStore(({ waiting, code }) => waiting || code !== null);
  const welcomeSeen = usePreferences((preferences) => preferences.welcomeSeen);
  return (
    <Stack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerTitleStyle: { fontSize: 18, fontWeight: '500' },
        headerStyle: { backgroundColor: theme.background },
        freezeOnBlur: true,
        // Drawn by the system. On iOS it is the usual one.
        animation: 'slide_from_right',
      }}
    >
      {user && keepingCode ? (
        <Stack.Screen
          name="KeepCode"
          getComponent={() => KeepCodePage}
          options={{ headerShown: false, title: 'Guarda tu código', animation: 'fade' }}
        />
      ) : user ? (
        <>
          <Stack.Screen
            name="Tabs"
            component={Tabs}
            options={{ headerShown: false, title: 'Nuvora', animation: 'fade' }}
          />
          {detailScreens}
          {editorScreens}
        </>
      ) : (
        <>
          {/* The app opens on the first one. */}
          {!welcomeSeen && welcomeScreen}
          <Stack.Screen
            name="SignIn"
            getComponent={() => SignInPage}
            options={{ headerShown: false, title: 'Entrar', animation: 'fade' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
