import IconAlertCircle from '@tabler/icons-react-native/IconAlertCircle';
import IconCircleCheck from '@tabler/icons-react-native/IconCircleCheck';
import IconInfoCircle from '@tabler/icons-react-native/IconInfoCircle';
import { useEffect, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { Spacing, useInkColors } from '../theme';
import type { IconComponent } from './icon';
import { Appear } from './motion';
import { Text } from './text';
import { ToastLayer } from './toast-layer';

type Kind = 'success' | 'error' | 'info';
type Options = {
  /** Which one, or how much: "$ 45.000 en Mercado". */
  detail?: string;
  /** To take back what was just done. */
  action?: { label: string; onPress: () => void };
};
type Notice = Options & { id: number; kind: Kind; title: string };

const SHORT = 3000;
/** For what has more to read, or something to press. */
const LONG = 7000;

const icons: Record<Kind, IconComponent> = {
  success: IconCircleCheck,
  error: IconAlertCircle,
  info: IconInfoCircle,
};

const useNotice = create<{ notice: Notice | null }>(() => ({ notice: null }));

let count = 0;

function show(kind: Kind, title: string, options?: Options) {
  count += 1;
  useNotice.setState({ notice: { id: count, kind, title, ...options } });
}

/** Errors come as sentences: what happened and then, after a colon or a period, why or what to do. */
function showError(message: string) {
  const text = message.replace(/\.$/, '');
  const end = text.search(/[.:] /);
  if (end === -1) return show('error', text);
  const rest = text.slice(end + 2);
  show('error', text.slice(0, end), { detail: rest.charAt(0).toUpperCase() + rest.slice(1) });
}

/**
 * Short notices over any screen, which go away by themselves. Each one replaces the one before. A
 * mistake in a field is not one of them: it stays next to its field until it is corrected.
 */
export const toast = {
  success: (title: string, options?: Options) => show('success', title, options),
  info: (title: string, options?: Options) => show('info', title, options),
  error: showError,
  clear: () => useNotice.setState({ notice: null }),
};

/** Draws the notices. The app has one, over everything else. */
export function Toaster() {
  const { notice } = useNotice();
  return notice && <Toast key={notice.id} {...notice} />;
}

/** Ink, the opposite of the screen, so it is never mistaken for one more card. */
function Toast({ kind, title, detail, action }: Notice) {
  const insets = useSafeAreaInsets();
  const ink = useInkColors();
  const StatusIcon = icons[kind];
  const failed = kind === 'error';
  const duration = failed || action ? LONG : SHORT;
  useEffect(() => {
    const timer = setTimeout(toast.clear, duration);
    return () => clearTimeout(timer);
  }, [duration]);
  // Pushed back to where it came from. A tap is left to what is inside.
  const [swipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dy }) => dy < -6,
      onPanResponderRelease: (_, { dy }) => {
        if (dy < -12) toast.clear();
      },
    }),
  );
  return (
    <ToastLayer>
      {/* At the top, where the keyboard does not cover it. */}
      <View pointerEvents="box-none" style={[styles.place, { top: insets.top + Spacing.two }]}>
        <Appear style={styles.box}>
          <View
            {...swipe.panHandlers}
            accessibilityRole="alert"
            accessibilityLiveRegion={failed ? 'assertive' : 'polite'}
            className="flex-row items-center overflow-hidden rounded-2xl bg-foreground"
            style={styles.shadow}
          >
            <Pressable
              accessibilityHint="Toca para cerrar"
              onPress={toast.clear}
              className="min-h-12 shrink flex-row items-center gap-3 px-4 py-3"
            >
              <View className="shrink-0">
                <StatusIcon
                  size={22}
                  strokeWidth={1.6}
                  color={failed ? ink.expense : kind === 'success' ? ink.income : ink.text}
                />
              </View>
              <View className="shrink">
                <Text variant="strong" color="onInk">
                  {title}
                </Text>
                {detail && (
                  <Text variant="small" color="onInk" style={styles.detail}>
                    {detail}
                  </Text>
                )}
              </View>
            </Pressable>
            {action && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  toast.clear();
                  action.onPress();
                }}
                className="min-h-12 justify-center self-stretch pr-5 pl-2 active:opacity-70"
              >
                <Text variant="strong" color="onInk" className="underline">
                  {action.label}
                </Text>
              </Pressable>
            )}
          </View>
        </Appear>
      </View>
    </ToastLayer>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 20, alignItems: 'center' },
  // As wide as what it says.
  box: { maxWidth: 420 },
  shadow: { boxShadow: '0 8px 24px rgba(0, 0, 0, 0.16)' },
  detail: { opacity: 0.75 },
});
