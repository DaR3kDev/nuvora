import type { Columns } from './read-table';
import type { Choices, Plan } from './to-movements';

/** What the user still has to choose before importing, or `null`. */
export function missingIn(plan: Plan, columns: Columns, chosen: Choices) {
  const { rows, uncategorized, needsAccount } = plan;
  if (columns.date === undefined) return 'Elige cuál columna es la fecha';
  if ([columns.amount, columns.debit, columns.credit].every((column) => column === undefined)) {
    return 'Elige cuál columna es el valor';
  }
  if (rows.length === 0) return 'Ninguna fila se puede importar. Revisa las columnas';
  if (needsAccount && !chosen.accountId) return 'Elige una cuenta';
  if (uncategorized.has('expense') && !chosen.expenseCategoryId) {
    return 'Elige una categoría para los gastos';
  }
  if (uncategorized.has('income') && !chosen.incomeCategoryId) {
    return 'Elige una categoría para los ingresos';
  }
  return null;
}
