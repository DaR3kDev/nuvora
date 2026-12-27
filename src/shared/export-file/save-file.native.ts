import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// In the app's private storage. Only the app the user picks gets to read it.
const folder = () => new Directory(Paths.cache, 'export');

/** Opens the phone's menu to save it or send it somewhere. */
export async function saveFile(name: string, text: string) {
  deleteExport();
  folder().create({ intermediates: true });
  const file = new File(folder(), name);
  file.writeSync(text);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle: 'Guardar tus movimientos',
  });
}

/** It stays while another app may be reading it, until the next one or until signing out. */
export function deleteExport() {
  try {
    folder().delete();
  } catch {
    // There was none.
  }
}
