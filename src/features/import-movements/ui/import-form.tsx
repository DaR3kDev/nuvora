import { useRef, useState } from 'react';

import type { Account } from '~/entities/account';
import type { Category } from '~/entities/category';
import { importTransactions, undoImport } from '~/entities/transaction';
import { countOf } from '~/shared/lib';
import {
  Button,
  Choices,
  Disclosure,
  Field,
  Text,
  toast,
  toOptions,
  usePending,
} from '~/shared/ui';

import { type OpenedFile, openTable } from '../api/open-table';
import { missingIn } from '../model/missing';
import type { Columns } from '../model/read-table';
import { type Choices as Chosen, toMovements } from '../model/to-movements';
import { CategoryChoice } from './category-choice';
import { ColumnChoices } from './column-choices';
import { FileSummary } from './file-summary';
import { ImportDone } from './import-done';
import { Preview } from './preview';

type Props = { accounts: Account[]; categories: Category[]; onDone: () => void };

const typeOptions = [
  { value: 'expense', label: 'Gastos' },
  { value: 'income', label: 'Ingresos' },
] as const;

/** The one for everything else, if the user kept it. */
const usual = (categories: Category[], type: Category['type']) =>
  categories.find((one) => one.type === type && /^otr[oa]s?\b/i.test(one.name))?.id ?? '';

export function ImportForm({ accounts, categories, onDone }: Props) {
  const [file, setFile] = useState<OpenedFile | null>(null);
  const [columns, setColumns] = useState<Columns>({});
  const [chosen, setChosen] = useState<Chosen>(() => ({
    accountId: accounts.length === 1 ? accounts[0].id : '',
    expenseCategoryId: usual(categories, 'expense'),
    incomeCategoryId: usual(categories, 'income'),
    unsigned: 'expense',
  }));
  const [open, setOpen] = useState(false);
  const [pending, run] = usePending();
  const [done, setDone] = useState<{ added: number; repeated: number } | null>(null);
  // They last if the connection is lost halfway: the button sends the rest, and undoing takes all.
  const added = useRef<string[]>([]);
  const choose = (change: Partial<Chosen>) => setChosen({ ...chosen, ...change });

  async function pick() {
    const opened = await openTable();
    if (!opened) return;
    if ('problem' in opened) return toast.error(opened.problem);
    const { columns } = opened.table;
    setFile(opened);
    setColumns(columns);
    setOpen(columns.date === undefined);
    setDone(null);
    added.current = [];
  }

  const undo = () =>
    run(async () => {
      await undoImport(added.current);
      added.current = [];
      setDone(null);
      toast.success('Importación deshecha');
    });

  if (!file) return <Button label="Elegir archivo" onPress={pick} />;

  if (done) {
    return <ImportDone {...done} pending={pending} onUndo={undo} onDone={onDone} />;
  }

  const plan = toMovements(file.table, columns, { accounts, categories }, chosen);
  const { rows, skipped, uncategorized, needsAccount, isUnsigned } = plan;
  const missing = missingIn(plan, columns, chosen);

  const send = () =>
    run(async () => {
      await importTransactions(rows, (ids) => added.current.push(...ids));
      const total = added.current.length;
      setDone({ added: total, repeated: rows.length - total });
    });

  return (
    <>
      <FileSummary name={file.name} rows={rows} />
      <Disclosure
        title="Columnas del archivo"
        detail="Revisa que cada una sea la correcta"
        open={open}
        onToggle={() => setOpen(!open)}
      >
        <ColumnChoices headers={file.table.headers} columns={columns} onChange={setColumns} />
      </Disclosure>
      {isUnsigned && rows.length > 0 && (
        <Field label="¿Qué son estos valores?" hint="El archivo no lo dice">
          <Choices
            label="¿Qué son estos valores?"
            options={typeOptions}
            value={chosen.unsigned}
            onChange={(unsigned) => choose({ unsigned })}
            segmented
          />
        </Field>
      )}
      {needsAccount && (
        <Field label="Cuenta">
          <Choices
            label="Cuenta"
            options={toOptions(accounts)}
            value={chosen.accountId}
            onChange={(accountId) => choose({ accountId })}
          />
        </Field>
      )}
      {uncategorized.has('expense') && (
        <CategoryChoice
          label="Categoría de los gastos"
          categories={categories.filter((one) => one.type === 'expense')}
          value={chosen.expenseCategoryId}
          onChange={(expenseCategoryId) => choose({ expenseCategoryId })}
        />
      )}
      {uncategorized.has('income') && (
        <CategoryChoice
          label="Categoría de los ingresos"
          categories={categories.filter((one) => one.type === 'income')}
          value={chosen.incomeCategoryId}
          onChange={(incomeCategoryId) => choose({ incomeCategoryId })}
        />
      )}
      <Preview rows={rows} skipped={skipped} accounts={accounts} categories={categories} />
      <Text variant="small" color="textSecondary">
        El saldo de tus cuentas cambia con estos movimientos. Los ingresos no se reparten en tus
        cajitas.
      </Text>
      {missing && <Text color="textSecondary">{missing}.</Text>}
      <Button
        label={
          pending ? 'Importando…' : `Importar ${countOf(rows.length, 'movimiento', 'movimientos')}`
        }
        disabled={pending || missing !== null}
        onPress={send}
      />
      <Button label="Elegir otro archivo" variant="secondary" disabled={pending} onPress={pick} />
    </>
  );
}
