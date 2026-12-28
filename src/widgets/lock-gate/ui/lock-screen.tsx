import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isExhausted, useLockStore } from '~/entities/app-lock';
import { SignOutButton } from '~/features/sign-out';
import { UnlockPad } from '~/features/unlock-app';
import { Spacing, useTheme } from '~/shared/theme';
import { Button, Logo, Text } from '~/shared/ui';

export function LockScreen({ biometrics }: { biometrics: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [forgotten, setForgotten] = useState(false);
  const exhausted = useLockStore(({ attempts }) => isExhausted(attempts));
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.four },
      ]}
    >
      <View style={styles.header}>
        <Logo size={48} />
        <Text variant="heading" accessibilityRole="header">
          Nuvora está bloqueada
        </Text>
      </View>
      <UnlockPad biometrics={biometrics} />
      {forgotten || exhausted ? (
        <View style={styles.forgotten}>
          <Text color="textSecondary" style={styles.center}>
            Cierra la sesión y vuelve a entrar con tu usuario y contraseña. Luego podrás crear otro
            PIN.
          </Text>
          <SignOutButton />
        </View>
      ) : (
        <Button label="Olvidé mi PIN" variant="secondary" onPress={() => setForgotten(true)} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  header: { alignItems: 'center', gap: Spacing.three },
  forgotten: { gap: Spacing.two, maxWidth: 360 },
  center: { textAlign: 'center' },
});
