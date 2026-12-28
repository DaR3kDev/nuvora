/** Opens the browser's own dialog. `null` when nothing was chosen. See `pick-file.native.ts`. */
export const pickFile = () =>
  new Promise<{ name: string; bytes: Uint8Array } | null>((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,.txt,.tsv,text/csv,text/plain';
    input.addEventListener('cancel', () => resolve(null));
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      try {
        resolve({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
      } catch (reason) {
        reject(reason);
      }
    });
    input.click();
  });
