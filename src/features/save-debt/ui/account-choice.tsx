import type { Account } from '~/entities/account';
import { Choices, Field, toOptions } from '~/shared/ui';

type Props = {
  label: string;
  hint?: string;
  error?: string;
  accounts: Account[];
  value: string | null;
  onChange: (accountId: string | null) => void;
};

/** Stands for `null`, which cannot be an option. */
const NONE = '';

/** An account, or none when the money did not go through any of them. */
export function AccountChoice({ label, hint, error, accounts, value, onChange }: Props) {
  return (
    <Field label={label} hint={hint} error={error}>
      <Choices
        label={label}
        options={[...toOptions(accounts), { value: NONE, label: 'Ninguna' }]}
        value={value ?? NONE}
        onChange={(next) => onChange(next === NONE ? null : next)}
      />
    </Field>
  );
}
