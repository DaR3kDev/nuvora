import { type ReactNode, useEffect } from 'react';
import { AppState, BackHandler, Keyboard, StyleSheet, View } from 'react-native';

import { lock, useLock } from '~/entities/app-lock';
import { useSession } from '~/entities/session';
import { toast } from '~/shared/ui';

import { LockScreen } from './lock-screen';
import { Overlay } from './overlay';
import { useScreenProtection } from './use-screen-protection';

/** Covers the whole app while it is locked. What was open stays underneath, as it was. */
export function LockGate({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const { settings, locked } = useLock(user?.id);
  const delay = settings?.delay;
  useScreenProtection(settings !== null);

  useEffect(() => {
    if (delay === undefined) return;
    let leftAt: number | null = null;
    // "inactive" is ignored: system prompts and the notification shade also cause it.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        leftAt = Date.now();
        if (delay === 0) lock();
      } else if (state === 'active' && leftAt !== null) {
        const away = Date.now() - leftAt;
        leftAt = null;
        // Negative when the clock was set back while away.
        if (away < 0 || away >= delay * 60_000) lock();
      }
    });
    return () => subscription.remove();
  }, [delay]);

  useEffect(() => {
    if (!locked) return;
    Keyboard.dismiss();
    // The last notice could have an amount.
    toast.clear();
    // Otherwise Android's back button would move through the screens underneath.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => subscription.remove();
  }, [locked]);

  return (
    <View style={styles.fill}>
      <View
        style={styles.fill}
        aria-hidden={locked}
        accessibilityElementsHidden={locked}
        importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
      {settings && locked && (
        <Overlay>
          <LockScreen biometrics={settings.biometrics} />
        </Overlay>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
