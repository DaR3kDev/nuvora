import type { Category } from '~/entities/category';
import { Choices, Field, toOptions } from '~/shared/ui';

type Props = {
  label: string;
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
};

/** Where to put the movements that do not bring a category the user has. */
export function CategoryChoice({ label, categories, value, onChange }: Props) {
  return (
    <Field
      label={label}
      hint="Para los que no traen una de las tuyas. Puedes cambiarla después en cada uno."
    >
      <Choices label={label} options={toOptions(categories)} value={value} onChange={onChange} />
    </Field>
  );
}
