import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RecoverForm } from '~/features/recovery-code';
import { SignInForm, SignUpForm } from '~/features/sign-in';
import type { ScreenProps } from '~/shared/navigation';
import { Spacing } from '~/shared/theme';
import { Appear, Button, FormScreen, Loaded, Logo, Text } from '~/shared/ui';

const views = {
  known: { title: 'Entra a Nuvora', Form: SignInForm },
  new: { title: 'Crea tu cuenta', Form: SignUpForm },
  forgot: { title: 'Recupera tu acceso', Form: RecoverForm },
};

export function SignInPage({ route }: ScreenProps<'SignIn'>) {
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<keyof typeof views>(
    route.params?.view === 'new' ? 'new' : 'known',
  );
  const { title, Form } = views[view];
  return (
    <FormScreen>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.five }]}>
        <Logo size={56} />
        <Appear key={view} style={styles.title}>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          <Text color="textSecondary">Separa tu dinero y mira cuánto te queda libre</Text>
        </Appear>
      </View>
      <Loaded key={view}>
        <Form />
      </Loaded>
      {view === 'known' ? (
        <>
          <Button label="Crear una cuenta" variant="secondary" onPress={() => setView('new')} />
          <Button
            label="Olvidé mi contraseña"
            variant="secondary"
            onPress={() => setView('forgot')}
          />
        </>
      ) : (
        <Button
          label={view === 'new' ? 'Ya tengo cuenta' : 'Volver a entrar'}
          variant="secondary"
          onPress={() => setView('known')}
        />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  header: { gap: Spacing.three },
  title: { gap: Spacing.one },
});
