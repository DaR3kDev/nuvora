import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SignInForm, SignUpForm } from '~/features/sign-in';
import { Spacing } from '~/shared/theme';
import { Appear, Button, FormScreen, Loaded, Logo, Text } from '~/shared/ui';

export function SignInPage() {
  const insets = useSafeAreaInsets();
  const [isNew, setIsNew] = useState(false);
  return (
    <FormScreen>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.five }]}>
        <Logo size={56} />
        <Appear key={isNew ? 'new' : 'known'}>
          <Text variant="title" accessibilityRole="header">
            {isNew ? 'Crea tu cuenta' : 'Entra a Nuvora'}
          </Text>
        </Appear>
      </View>
      <Loaded key={isNew ? 'new' : 'known'}>{isNew ? <SignUpForm /> : <SignInForm />}</Loaded>
      <Button
        label={isNew ? 'Ya tengo cuenta' : 'Crear una cuenta'}
        variant="secondary"
        onPress={() => setIsNew(!isNew)}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({ header: { gap: Spacing.three } });
