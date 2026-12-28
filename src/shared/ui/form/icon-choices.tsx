import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../actions/button';
import { Unfold } from '../motion';
import { Choices, type Option } from './choices';

/** Two lines. */
const SHORT = 10;

type Props<T extends string> = {
  label: string;
  /** The most common ones first. */
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
};

/** One icon among many. Only the most common ones show until the rest are asked for. */
export function IconChoices<T extends string>({ label, options, value, onChange }: Props<T>) {
  const [open, setOpen] = useState(false);
  const chosen = options.findIndex((option) => option.value === value);
  // The chosen one is always in sight.
  const shown =
    chosen < SHORT ? options.slice(0, SHORT) : [...options.slice(0, SHORT - 1), options[chosen]];
  return (
    <View className="gap-2">
      {open ? (
        <Unfold>
          <Choices label={label} options={options} value={value} onChange={onChange} iconsOnly />
        </Unfold>
      ) : (
        <Choices label={label} options={shown} value={value} onChange={onChange} iconsOnly />
      )}
      <Button
        label={open ? 'Ver menos' : `Ver los ${options.length} iconos`}
        variant="secondary"
        onPress={() => setOpen(!open)}
      />
    </View>
  );
}
