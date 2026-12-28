import { Choices, Field } from '~/shared/ui';

import type { Field as Column, Columns } from '../model/read-table';

const NONE = '';

const columnLabels: Record<Column, string> = {
  date: 'Fecha',
  amount: 'Valor',
  debit: 'Débitos o salidas',
  credit: 'Créditos o entradas',
  type: 'Tipo (gasto o ingreso)',
  category: 'Categoría',
  account: 'Cuenta',
  note: 'Nota o descripción',
};

type Props = { headers: string[]; columns: Columns; onChange: (columns: Columns) => void };

/** Which column of the file has each thing. */
export function ColumnChoices({ headers, columns, onChange }: Props) {
  return (Object.keys(columnLabels) as Column[]).map((field) => (
    <Field key={field} label={columnLabels[field]}>
      <Choices
        label={columnLabels[field]}
        options={[
          ...headers.map((label, index) => ({ value: String(index), label })),
          { value: NONE, label: 'Ninguna' },
        ]}
        value={columns[field] === undefined ? NONE : String(columns[field])}
        onChange={(at) => onChange({ ...columns, [field]: at === NONE ? undefined : Number(at) })}
      />
    </Field>
  ));
}
