import { movementRows, type Row } from './movement-rows';

/** From left to right. */
const columns: [title: string, key: keyof Row][] = [
  ['Fecha', 'date'],
  ['Tipo', 'type'],
  ['Valor', 'amount'],
  ['Cuenta', 'account'],
  ['Cuenta de destino', 'toAccount'],
  ['Categoría', 'category'],
  ['Cajita', 'pocket'],
  ['Cajita de destino', 'toPocket'],
  ['Nota', 'note'],
];

function toCell(value: string | number | null | undefined) {
  if (typeof value === 'number') return String(value);
  const text = value ?? '';
  // Spreadsheets would run a text that starts like a formula.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[";\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

const toLine = (cells: (string | number | null | undefined)[]) => cells.map(toCell).join(';');

/** Everything the user recorded, from the newest, as a file that Excel opens in Spanish. */
export async function exportMovements(userId: string) {
  const rows = await movementRows(userId);
  const lines = [
    toLine(columns.map(([title]) => title)),
    ...rows.map((row) => toLine(columns.map(([, key]) => row[key]))),
  ];
  // The mark at the start tells Excel that the accents are UTF-8.
  return { count: rows.length, csv: `\uFEFF${lines.join('\r\n')}\r\n` };
}
