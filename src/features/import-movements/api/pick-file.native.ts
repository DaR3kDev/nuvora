import { File } from 'expo-file-system';

/** Opens the phone's file picker. Only the file the user chooses can be read. */
export async function pickFile() {
  // Many phones do not know what a CSV is and call it something else.
  const { result } = await File.pickFileAsync({ mimeTypes: ['*/*'] });
  return result && { name: result.name, bytes: await result.bytes() };
}
