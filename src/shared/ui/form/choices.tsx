import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { SlidingSegment, usePressScale } from '../motion';
import { Text } from '../text';

const group = 'flex-row flex-wrap gap-2';
const segments = 'flex-row rounded-xl bg-secondary p-1';

type Option<T extends string> = { value: T; label: string; icon?: ReactNode };

type Props<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** Shows only the icons. The label is still read by screen readers. */
  iconsOnly?: boolean;
  /** Joined on one line, for two or three short options that split everything there is. */
  segmented?: boolean;
};

/** Single choice among a few options, wrapping onto as many lines as needed. */
export function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
  iconsOnly,
  segmented,
}: Props<T>) {
  const chosen = options.findIndex((option) => option.value === value);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className={segmented ? segments : group}
    >
      {segmented && chosen >= 0 && (
        <View pointerEvents="none" style={styles.track}>
          <SlidingSegment index={chosen} count={options.length}>
            <View className="flex-1 rounded-lg bg-selected" />
          </SlidingSegment>
        </View>
      )}
      {options.map((option) => (
        <OptionButton
          key={option.value}
          role="radio"
          option={option}
          selected={option.value === value}
          onPress={() => onChange(option.value)}
          iconsOnly={iconsOnly}
          segmented={segmented}
        />
      ))}
    </View>
  );
}

type MultiProps<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  values: readonly T[];
  /** Receives the option that was turned on or off. */
  onToggle: (value: T) => void;
};

/** Like `Choices`, with any number of options selected. */
export function MultiChoices<T extends string>({
  label,
  options,
  values,
  onToggle,
}: MultiProps<T>) {
  return (
    <View accessibilityLabel={label} className={group}>
      {options.map((option) => (
        <OptionButton
          key={option.value}
          role="checkbox"
          option={option}
          selected={values.includes(option.value)}
          onPress={() => onToggle(option.value)}
        />
      ))}
    </View>
  );
}

type OptionButtonProps = {
  role: 'radio' | 'checkbox';
  option: Option<string>;
  selected: boolean;
  onPress: () => void;
  iconsOnly?: boolean;
  segmented?: boolean;
};

function OptionButton({
  role,
  option,
  selected,
  onPress,
  iconsOnly,
  segmented,
}: OptionButtonProps) {
  const { style, handlers } = usePressScale();
  const box = segmented
    ? 'min-h-11 rounded-lg px-2'
    : `min-h-12 min-w-12 rounded-xl border bg-secondary px-3.5 ${selected ? 'border-foreground' : 'border-secondary'}`;
  return (
    <Animated.View style={[segmented && styles.segment, style]}>
      <Pressable
        accessibilityRole={role}
        accessibilityLabel={option.label}
        accessibilityState={{ checked: selected }}
        aria-checked={selected}
        onPress={onPress}
        {...handlers}
        className={`flex-row items-center justify-center gap-2 active:opacity-70 ${box}`}
      >
        {option.icon}
        {!iconsOnly && (
          <Text color={selected || !segmented ? 'text' : 'textSecondary'}>{option.label}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // As far from the edges as the options, which the padding of the line sets.
  track: { position: 'absolute', top: 4, right: 4, bottom: 4, left: 4 },
  segment: { flex: 1 },
});
