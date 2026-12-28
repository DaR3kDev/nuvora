import { useMoney } from '~/shared/lib';
import { Choices, Field } from '~/shared/ui';

/** The usual ones in Colombia. One that is not here is added when it is already chosen. */
const installmentCounts = [1, 2, 3, 6, 12, 18, 24, 36, 48];

type Props = { count: number; amount: number; onChange: (count: number) => void };

/** In how many months a purchase with a credit card is paid. */
export function InstallmentsField({ count, amount, onChange }: Props) {
  const money = useMoney();
  const counts = [...new Set([...installmentCounts, count])].sort((a, b) => a - b);
  return (
    <Field
      label="Cuotas"
      hint={
        count > 1 && amount > 0
          ? `Cerca de ${money(Math.round(amount / count))} al mes, sin intereses`
          : undefined
      }
    >
      <Choices
        label="Cuotas"
        options={counts.map((value) => ({ value: String(value), label: String(value) }))}
        value={String(count)}
        onChange={(value) => onChange(Number(value))}
      />
    </Field>
  );
}
