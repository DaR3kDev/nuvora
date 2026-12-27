import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { removeLock } from '~/entities/app-lock';
import { signOut } from '~/entities/session';
import { deleteExport } from '~/shared/export-file';
import { Spacing } from '~/shared/theme';
import { Button, FormError } from '~/shared/ui';

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function leave() {
    setPending(true);
    setError(null);
    try {
      await signOut();
      deleteExport();
      // Without a session there is nothing to protect, and it lets a forgotten PIN be replaced.
      await removeLock();
    } catch (reason) {
      setError((reason as Error).message);
      setPending(false);
    }
  }

  return (
    <View style={styles.box}>
      {error && <FormError message={error} />}
      <Button
        label={pending ? 'Un momento…' : 'Cerrar sesión'}
        variant="secondary"
        disabled={pending}
        onPress={leave}
      />
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: Spacing.two } });
