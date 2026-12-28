import { decode, readTable, type Table } from '../model/read-table';
import { pickFile } from './pick-file';

const MAX_BYTES = 2_000_000;
const MAX_ROWS = 5000;

export type OpenedFile = { name: string; table: Table };

/** What the user picked, or why it cannot be used. `null` when they picked nothing. */
export async function openTable(): Promise<OpenedFile | { problem: string } | null> {
  try {
    const picked = await pickFile();
    if (!picked) return null;
    if (picked.bytes.length > MAX_BYTES) {
      return { problem: 'El archivo es demasiado grande. Descárgalo por partes, mes a mes.' };
    }
    const table = readTable(decode(picked.bytes));
    if (!table) {
      return {
        problem: 'No es un archivo CSV. En Excel, guárdalo como «CSV» e inténtalo de nuevo.',
      };
    }
    if (table.rows.length > MAX_ROWS) {
      return { problem: `Tiene más de ${MAX_ROWS} filas. Descárgalo por partes, mes a mes.` };
    }
    return { name: picked.name, table };
  } catch {
    return { problem: 'No se pudo abrir el archivo. Inténtalo de nuevo.' };
  }
}
