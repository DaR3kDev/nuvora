import { test } from 'node:test';

import { readTable, type Table } from '~/features/import-movements/model/read-table';
import { toMovements } from '~/features/import-movements/model/to-movements';

import { chosen } from '../../support/bank-file';
import { newUser } from '../../support/database';
import { expect, failure } from '../../support/expect';

const { exportMovements } = await import('~/server/reports/export');
const { importRepository } = await import('~/server/repositories/import');
const { categoryRepository } = await import('~/server/repositories/categories');
const { accountRepository } = await import('~/server/repositories/accounts');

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
