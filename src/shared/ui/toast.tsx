import IconAlertCircle from '@tabler/icons-react-native/IconAlertCircle';
import IconCircleCheck from '@tabler/icons-react-native/IconCircleCheck';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { Spacing } from '../theme';
import { Icon } from './icon';
import { Appear } from './motion';
import { Text } from './text';
import { ToastLayer } from './toast-layer';

type Kind = 'success' | 'error';
type Notice = { id: number; kind: Kind; message: string };

/** An error takes longer to read, and says what to do. */
const DURATION: Record<Kind, number> = { success: 3000, error: 7000 };

const useNotice = create<{ notice: Notice | null }>(() => ({ notice: null }));

let count = 0;

function show(kind: Kind, message: string) {
  count += 1;
  useNotice.setState({ notice: { id: count, kind, message } });
}

/**
 * Short notices over any screen, which go away by themselves. Each one replaces the one before. A
 * mistake in a field is not one of them: it stays next to its field until it is corrected.
 */
export const toast = {
  success: (message: string) => show('success', message),
  error: (message: string) => show('error', message),
  clear: () => useNotice.setState({ notice: null }),
};

/** Draws the notices. The app has one, over everything else. */
export function Toaster() {
  const { notice } = useNotice();
  return notice && <Toast key={notice.id} {...notice} />;
}

function Toast({ kind, message }: Notice) {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const timer = setTimeout(toast.clear, DURATION[kind]);
    return () => clearTimeout(timer);
  }, [kind]);
  const failed = kind === 'error';
  return (
    <ToastLayer>
      {/* At the top, where the keyboard does not cover it. */}
      <View pointerEvents="box-none" style={[styles.place, { top: insets.top + Spacing.two }]}>
        <Appear style={styles.box}>
          <Pressable
            accessibilityRole="alert"
            accessibilityLiveRegion={failed ? 'assertive' : 'polite'}
            accessibilityHint="Toca para cerrar"
            onPress={toast.clear}
            className="flex-row items-center gap-3 rounded-2xl border border-border bg-popover p-4"
            style={styles.shadow}
          >
            <Icon
              icon={failed ? IconAlertCircle : IconCircleCheck}
              size={22}
              color={failed ? 'expense' : 'income'}
            />
            <Text className="flex-1">{message}</Text>
          </Pressable>
        </Appear>
      </View>
    </ToastLayer>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 20, alignItems: 'center' },
  box: { width: '100%', maxWidth: 420 },
  shadow: { boxShadow: '0 8px 24px rgba(0, 0, 0, 0.16)' },
});
