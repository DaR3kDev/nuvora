import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Radius, Spacing, useTheme } from '../../theme';
import { Text } from '../text';

type Option<T extends string> = { value: T; label: string; icon?: ReactNode };

type Props<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** Shows only the icons. The label is still read by screen readers. */
  iconsOnly?: boolean;
};

/** Single choice among a few options, wrapping onto as many lines as needed. */
export function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
  iconsOnly,
}: Props<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
      {options.map((option) => (
        <OptionButton
          key={option.value}
          role="radio"
          option={option}
          selected={option.value === value}
          onPress={() => onChange(option.value)}
          iconsOnly={iconsOnly}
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
    <View accessibilityLabel={label} style={styles.group}>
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
};

function OptionButton({ role, option, selected, onPress, iconsOnly }: OptionButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={option.label}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        {
          backgroundColor: selected ? theme.selected : theme.surface,
          // The two fills are close in tone: the outline is what tells them apart.
          borderColor: selected ? theme.accent : theme.surface,
        },
        pressed && styles.pressed,
      ]}
    >
      {option.icon}
      {!iconsOnly && <Text variant={selected ? 'strong' : 'body'}>{option.label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  option: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 14,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Radius.control,
  },
  pressed: { opacity: 0.7 },
});
