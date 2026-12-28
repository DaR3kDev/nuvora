/** Spanish letters without accents nor capitals, to compare names. */
export const fold = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

/** Excel and many banks still save files in the old encoding of Windows. */
export function decode(bytes: Uint8Array) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    let text = '';
    for (const byte of bytes) text += String.fromCharCode(byte);
    return text;
  }
}

/** The cells of a CSV. A quoted one can have separators, line breaks and doubled quotes. */
function split(text: string, separator: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const endRow = () => {
    row.push(cell.trim());
    if (row.some(Boolean)) rows.push(row);
    row = [];
    cell = '';
  };
  for (let at = 0; at < text.length; at += 1) {
    const letter = text[at];
    if (quoted) {
      if (letter !== '"') cell += letter;
      else if (text[at + 1] === '"') {
        cell += '"';
        at += 1;
      } else quoted = false;
    } else if (letter === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (letter === separator) {
      row.push(cell.trim());
      cell = '';
    } else if (letter === '\n') endRow();
    else if (letter !== '\r') cell += letter;
  }
  endRow();
  return rows;
}

/** How many rows have the same number of cells, when it is more than one. */
function regularity(rows: string[][]) {
  const counts = new Map<number, number>();
  for (const { length } of rows) if (length > 1) counts.set(length, (counts.get(length) ?? 0) + 1);
  return Math.max(0, ...counts.values());
}

/** What each column can be. */
export const fields = [
  'date',
  'amount',
  'debit',
  'credit',
  'type',
  'category',
  'account',
  'note',
] as const;
export type Field = (typeof fields)[number];
/** The position of each one, for those the file has. */
export type Columns = Partial<Record<Field, number>>;
export type Table = { headers: string[]; rows: string[][]; columns: Columns };

/** Names seen in files of banks, spreadsheets and other apps, from the most to the least exact. */
const names: Record<Field, string[]> = {
  date: ['fecha', 'date', 'dia'],
  amount: ['valor', 'monto', 'importe', 'amount', 'cantidad', 'total'],
  debit: ['debito', 'cargo', 'retiro', 'salida', 'gasto', 'debit', 'egreso'],
  credit: ['credito', 'abono', 'deposito', 'entrada', 'ingreso', 'credit'],
  type: ['tipo', 'type', 'naturaleza'],
  category: ['categoria', 'category'],
  account: ['cuenta', 'account', 'billetera'],
  note: [
    'nota',
    'descripcion',
    'concepto',
    'detalle',
    'description',
    'note',
    'referencia',
    'comercio',
  ],
};

function findColumns(cells: string[]): Columns {
  const headers = cells.map(fold);
  const columns: Columns = {};
  const taken = new Set<number>();
  for (const field of fields) {
    const at = [
      (header: string, name: string) => header === name || header === `${name}s`,
      (header: string, name: string) => header.startsWith(name),
    ].reduce((found, matches) => {
      for (const name of names[field]) {
        if (found >= 0) break;
        found = headers.findIndex((header, index) => !taken.has(index) && matches(header, name));
      }
      return found;
    }, -1);
    if (at < 0) continue;
    columns[field] = at;
    taken.add(at);
  }
  return columns;
}

const hasMoney = ({ amount, debit, credit }: Columns) =>
  amount !== undefined || debit !== undefined || credit !== undefined;

/** Banks write their name, the account and the dates before the table. */
const LAST_HEADER = 25;

/** The table of a file, or `null` when it does not have one. */
export function readTable(text: string): Table | null {
  const clean = text.replace(/^\uFEFF/, '');
  const [rows] = [';', '\t', '|', ',']
    .map((separator) => split(clean, separator))
    .sort((a, b) => regularity(b) - regularity(a));
  if (regularity(rows) < 2) return null;
  let start = rows.slice(0, LAST_HEADER).findIndex((cells) => {
    const columns = findColumns(cells);
    return columns.date !== undefined && hasMoney(columns);
  });
  // Without names that are known, the user says what each column is.
  if (start < 0) start = rows.findIndex(({ length }) => length > 1);
  // It starts with a movement and not with names.
  if (rows[start].some((cell) => /^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/.test(cell))) {
    const headers = rows[start].map((cell, index) => `Columna ${index + 1}: ${cell.slice(0, 20)}`);
    return { headers, rows: rows.slice(start), columns: {} };
  }
  const headers = rows[start].map((name, index) => name || `Columna ${index + 1}`);
  return { headers, rows: rows.slice(start + 1), columns: findColumns(rows[start]) };
}
