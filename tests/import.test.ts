import { test } from 'node:test';

import { decode, readTable, type Table } from '~/features/import-movements/model/read-table';
import { readAmount, readDay, toMovements } from '~/features/import-movements/model/to-movements';

import { expect, failure, newUser } from './setup';

const { exportMovements } = await import('~/server/reports/export');
const { importRepository } = await import('~/server/repositories/import');
const { categoryRepository } = await import('~/server/repositories/categories');
const { accountRepository } = await import('~/server/repositories/accounts');

const known = {
  accounts: [{ id: 'bank', name: 'Banco' }],
  categories: [
    { id: 'food', name: 'Alimentación', type: 'expense' as const },
    { id: 'other', name: 'Otros', type: 'expense' as const },
    { id: 'salary', name: 'Salario', type: 'income' as const },
  ],
};
const chosen = {
  accountId: 'bank',
  expenseCategoryId: 'other',
  incomeCategoryId: 'salary',
  unsigned: 'expense' as const,
};
const read = (text: string) => {
  const table = readTable(text) as Table;
  return toMovements(table, table.columns, known, chosen);
};

test('reads amounts and dates however they are written', () => {
  expect(
    [
      '$ 1.234.567,89',
      '1,234,567.4',
      '-50.000',
      '(5.000)',
      '5.000-',
      '35000',
      '1.5',
      '',
      'abc',
    ].map(readAmount),
  ).toEqual([1_234_568, 1_234_567, -50_000, -5000, -5000, 35_000, 2, null, null]);
  expect(
    ['2026-01-31', '31/01/2026', '1/2/26', '20260131', '2026/1/5 10:30', '31/02/2026', 'hoy'].map(
      (text) => readDay(text),
    ),
  ).toEqual(['2026-01-31', '2026-01-31', '2026-02-01', '2026-01-31', '2026-01-05', null, null]);
});

test('reads the file of a bank, with its cover and in the encoding of Windows', () => {
  const text = [
    'Banco de Prueba',
    'Titular: Ana',
    'Fecha,Descripción,Débito,Crédito,Saldo',
    '02/01/2026,"Compra ""La 14"", Cali","45.000,00",,100',
    '03/01/2026,Nómina,,"2.000.000,00",200',
    'Total,,1,2,3',
  ].join('\r\n');
  const bytes = Uint8Array.from(text, (letter) => letter.charCodeAt(0));
  const { rows, skipped } = read(decode(bytes));
  expect(rows.map(({ type, amount, date, note }) => [type, amount, date, note])).toEqual([
    ['expense', 45_000, '2026-01-02', 'Compra "La 14", Cali'],
    ['income', 2_000_000, '2026-01-03', 'Nómina'],
  ]);
  expect([...skipped.values()]).toEqual([1]);
});

test('uses the sign, the names it knows and the order of the dates', () => {
  const { rows, isUnsigned, uncategorized } = read(
    'Date;Amount;Category\n01/25/2026;-1000;alimentacion\n02/03/2026;-1000;Rara\n02/03/2026;-1000;Rara',
  );
  expect(isUnsigned).toBe(false);
  expect([...uncategorized]).toEqual(['expense']);
  expect(rows.map(({ date, categoryId, copy }) => [date, categoryId, copy])).toEqual([
    ['2026-01-25', 'food', 0],
    ['2026-02-03', 'other', 0],
    ['2026-02-03', 'other', 1],
  ]);
  expect(read('Fecha;Valor\n2026-01-01;10\n2026-01-02;20').isUnsigned).toBe(true);
  expect(readTable('esto no es una tabla')).toBe(null);
  // Without names, the first line is a movement too.
  const bare = readTable('2026-01-01;Pan;-10\n2026-01-02;Leche;-20') as Table;
  expect(toMovements(bare, { date: 0, note: 1, amount: 2 }, known, chosen).rows.length).toBe(2);
  // What Nuvora downloads has more than incomes and expenses.
  const kinds = [
    'Gasto',
    'Ingreso',
    'Transferencia',
    'Retiro de cajita',
    'Abono pagado',
    'Abono recibido',
  ];
  const own = ['Fecha;Tipo;Valor', ...kinds.map((kind) => `2026-01-01;${kind};10`)].join('\n');
  expect(read(own).rows.map(({ type }) => type)).toEqual(['expense', 'income']);
});

test('adds each movement once, and can take them back', async () => {
  const { userId, bank, balance, category } = await newUser();
  const text =
    'Fecha;Tipo;Valor;Cuenta;Categoría;Nota\n2026-01-02;Gasto;5000;Banco;Mercado;=Pan\n2026-01-02;Gasto;5000;Banco;Mercado;=Pan\n2026-01-03;Ingreso;9000;Banco;Salario;';
  const table = readTable(text) as Table;
  const own = {
    accounts: await accountRepository.list(userId),
    categories: await categoryRepository.list(userId),
  };
  const { rows } = toMovements(table, table.columns, own, chosen);
  const { ids } = await importRepository.add(userId, { rows });
  expect([ids.length, await balance(bank)]).toEqual([3, 999_000]);
  expect((await importRepository.add(userId, { rows })).ids).toEqual([]);

  // What Nuvora downloads can be read back, and nothing is repeated.
  const copy = readTable((await exportMovements(userId)).csv) as Table;
  const again = toMovements(copy, copy.columns, own, chosen);
  expect((await importRepository.add(userId, { rows: again.rows })).ids).toEqual([]);

  const other = await newUser();
  expect(await failure(importRepository.add(other.userId, { rows }))).toContain(
    'ya no está disponible',
  );
  await importRepository.undo(other.userId, { ids });
  expect(await balance(bank)).toBe(999_000);
  await importRepository.undo(userId, { ids });
  expect(await balance(bank)).toBe(1_000_000);
  const wrong = [{ ...rows[0], categoryId: category('Salario') }];
  expect(await failure(importRepository.add(userId, { rows: wrong }))).toContain(
    'ya no está disponible',
  );
});
