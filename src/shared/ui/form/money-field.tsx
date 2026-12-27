import { groupDigits, MAX_AMOUNT } from '../../lib/money';

import { TextField } from './field';

type Props = {
  label: string;
  /** Whole pesos, never negative. */
  value: number;
  onChange: (value: number) => void;
  error?: string;
  hint?: string;
  large?: boolean;
  autoFocus?: boolean;
  onBlur?: () => void;
};

export function MoneyField({ label, value, onChange, ...props }: Props) {
  return (
    <TextField
      label={label}
      value={value ? `$ ${groupDigits(String(value))}` : ''}
      placeholder="$ 0"
      keyboardType="number-pad"
      inputMode="numeric"
      onChangeText={(text) => {
        const next = Number(text.replace(/\D/g, ''));
        if (next <= MAX_AMOUNT) onChange(next);
      }}
      {...props}
    />
  );
}
