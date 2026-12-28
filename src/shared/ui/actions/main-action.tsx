import { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, useTheme } from '../../theme';
import { Appear } from '../motion';
import { Text } from '../text/text';
import { Button } from './button';

export type MainAction = {
  label: string;
  disabled: boolean;
  /** What is missing to be able to do it. */
  note?: string;
  onPress: () => void;
};

/** Gives the screen around its main action. `null` takes it away. */
export const MainActionSlot = createContext<(action: MainAction | null) => void>(() => {});

/** Keeps the action always in sight, at the end of the screen, while `active`. */
export function useMainAction({ label, disabled, note, onPress }: MainAction, active: boolean) {
  const show = useContext(MainActionSlot);
  // The function is another one each time the form is drawn. The bar only needs the last.
  const press = useRef(onPress);
  useLayoutEffect(() => {
    press.current = onPress;
  });
  useLayoutEffect(() => {
    if (active) show({ label, disabled, note, onPress: () => press.current() });
  }, [show, active, label, disabled, note]);
  useLayoutEffect(() => () => show(null), [show]);
}

export function MainActionBar({ label, disabled, note, onPress }: MainAction) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.background,
          borderColor: theme.border,
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      <View style={styles.content}>
        {note && (
          <Appear key={note}>
            <Text variant="small" color="expense">
              {note}
            </Text>
          </Appear>
        )}
        <Button label={label} disabled={disabled} onPress={onPress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, paddingHorizontal: 20 },
  content: { width: '100%', maxWidth: MaxContentWidth - 40, alignSelf: 'center', gap: 8 },
});
