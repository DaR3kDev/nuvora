import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import {
  askBiometrics,
  type BiometricSupport,
  getBiometricSupport,
  updateLock,
} from '~/entities/app-lock';
import { Spacing } from '~/shared/theme';
import { FormError, SwitchRow, Text } from '~/shared/ui';

const hints: Record<BiometricSupport, string> = {
  ready: 'Tu teléfono la comprueba. Nuvora nunca la ve ni la guarda.',
  'not-enrolled': 'Primero registra tu huella o rostro en los ajustes del teléfono.',
  unavailable: 'Este teléfono no tiene lector de huella ni reconocimiento facial.',
};

export function BiometricsSetting({ enabled }: { enabled: boolean }) {
  const [support, setSupport] = useState<BiometricSupport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const read = () => getBiometricSupport().then(setSupport, () => setSupport('unavailable'));
    read();
    // The user may come back from registering a fingerprint in the phone's settings.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') read();
    });
    return () => subscription.remove();
  }, []);

  async function change(next: boolean) {
    setError(null);
    if (!next) return updateLock({ biometrics: false });
    const accepted = await askBiometrics('Confirma tu huella o rostro').catch(() => false);
    if (accepted) updateLock({ biometrics: true });
    else setError('No se pudo confirmar. Inténtalo de nuevo.');
  }

  return (
    <View style={styles.box}>
      <SwitchRow
        label="Huella o rostro"
        value={enabled}
        disabled={!enabled && support !== 'ready'}
        onChange={change}
      />
      {error ? (
        <FormError message={error} />
      ) : (
        support && (
          <Text variant="small" color="textSecondary">
            {hints[support]}
          </Text>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: Spacing.one },
});
