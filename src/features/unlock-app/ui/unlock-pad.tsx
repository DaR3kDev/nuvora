import IconFingerprint from '@tabler/icons-react-native/IconFingerprint';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import {
  askBiometrics,
  checkPin,
  isExhausted,
  PIN_LENGTH,
  unlock,
  useLockStore,
} from '~/entities/app-lock';
import { Spacing } from '~/shared/theme';
import { FormError, Icon, PinPad, Text } from '~/shared/ui';

function formatWait(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return seconds < 60 ? `${seconds} s` : `${Math.ceil(seconds / 60)} min`;
}

/** Milliseconds left until another PIN can be tried. */
function useWait(until: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    if (until <= Date.now()) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [until]);
  return Math.max(0, until - now);
}

/** Asks for the fingerprint or face as soon as the app is in front, with the PIN as alternative. */
export function UnlockPad({ biometrics }: { biometrics: boolean }) {
  const [pin, setPin] = useState('');
  const [checking, setChecking] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const asking = useRef(false);
  const blockedUntil = useLockStore(({ attempts }) => attempts.blockedUntil);
  const exhausted = useLockStore(({ attempts }) => isExhausted(attempts));
  const wait = useWait(blockedUntil);

  async function ask() {
    if (!biometrics || asking.current) return;
    asking.current = true;
    try {
      if (await askBiometrics('Desbloquea Nuvora')) unlock();
    } catch {
      setError('No se pudo leer tu huella o rostro. Usa el PIN.');
    } finally {
      asking.current = false;
    }
  }
  const askInFront = useEffectEvent(ask);

  useEffect(() => {
    // The prompt itself makes iOS report "inactive", so only coming from the background asks again.
    let waiting = AppState.currentState !== 'active';
    if (!waiting) askInFront();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') waiting = true;
      if (state !== 'active' || !waiting) return;
      waiting = false;
      askInFront();
    });
    return () => subscription.remove();
  }, []);

  async function change(next: string) {
    setPin(next);
    setError(null);
    if (next.length < PIN_LENGTH) return;
    setChecking(true);
    if (await checkPin(next)) {
      unlock();
      return;
    }
    setPin('');
    setChecking(false);
    setError('Ese no es tu PIN.');
    setMistakes((count) => count + 1);
  }

  return (
    <View style={styles.box}>
      <View style={styles.message}>
        {exhausted ? (
          <FormError message="Demasiados intentos. Tu PIN ya no sirve para entrar." />
        ) : wait > 0 ? (
          <FormError message={`Demasiados intentos. Espera ${formatWait(wait)}.`} />
        ) : error ? (
          <FormError message={error} />
        ) : (
          <Text color="textSecondary">Escribe tu PIN de Nuvora</Text>
        )}
      </View>
      <PinPad
        value={pin}
        length={PIN_LENGTH}
        onChange={change}
        mistakes={mistakes}
        disabled={checking || exhausted || wait > 0}
        extraKey={
          biometrics
            ? {
                label: 'Usar huella o rostro',
                icon: <Icon icon={IconFingerprint} size={30} color="accent" />,
                onPress: ask,
              }
            : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: Spacing.two },
  message: { minHeight: 24 },
});
