import IconBackspace from '@tabler/icons-react-native/IconBackspace';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Spacing, useTheme } from '../theme';
import { Icon } from './icon';
import { Pop, Shake, usePressScale } from './motion';
import { Text } from './text';

type Props = {
  value: string;
  length: number;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** How many wrong ones were written. Each one shakes the dots. */
  mistakes?: number;
  /** Key at the bottom left. */
  extraKey?: { label: string; icon: ReactNode; onPress: () => void };
};

const rows = ['123', '456', '789'].map((row) => [...row]);

/** Number keys drawn by the app, so that no third-party keyboard sees the PIN. */
export function PinPad({ value, length, onChange, disabled, mistakes = 0, extraKey }: Props) {
  const theme = useTheme();
  const digit = (key: string) => (
    <Key
      key={key}
      label={key}
      disabled={disabled}
      onPress={() => value.length < length && onChange(value + key)}
    >
      <Text style={styles.digit}>{key}</Text>
    </Key>
  );
  return (
    <View style={styles.pad}>
      <Shake
        times={mistakes}
        accessible
        accessibilityLabel={`${value.length} de ${length} números escritos`}
        accessibilityLiveRegion="polite"
        style={styles.dots}
      >
        {Array.from({ length }, (_, index) => (
          <Pop
            // biome-ignore lint/suspicious/noArrayIndexKey: the dots never change order
            key={index}
            active={index < value.length}
            style={[
              styles.dot,
              { borderColor: theme.text },
              index < value.length && { backgroundColor: theme.text },
            ]}
          />
        ))}
      </Shake>
      {rows.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map(digit)}
        </View>
      ))}
      <View style={styles.row}>
        {extraKey ? (
          <Key label={extraKey.label} onPress={extraKey.onPress}>
            {extraKey.icon}
          </Key>
        ) : (
          <View style={styles.key} />
        )}
        {digit('0')}
        <Key label="Borrar" disabled={disabled} onPress={() => onChange(value.slice(0, -1))}>
          <Icon icon={IconBackspace} size={28} />
        </Key>
      </View>
    </View>
  );
}

type KeyProps = { label: string; onPress: () => void; disabled?: boolean; children: ReactNode };

function Key({ label, onPress, disabled, children }: KeyProps) {
  const theme = useTheme();
  const { style, handlers } = usePressScale();
  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={onPress}
        {...handlers}
        style={({ pressed }) => [
          styles.key,
          { backgroundColor: pressed ? theme.border : theme.raised },
          disabled && styles.dimmed,
        ]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pad: { alignItems: 'center', gap: Spacing.three },
  dots: { flexDirection: 'row', gap: Spacing.three, paddingVertical: Spacing.two },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
  row: { flexDirection: 'row', gap: Spacing.four },
  key: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 28, lineHeight: 36 },
  dimmed: { opacity: 0.4 },
});
