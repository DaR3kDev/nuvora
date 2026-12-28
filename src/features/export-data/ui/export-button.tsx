import { request } from '~/shared/api';
import { saveFile } from '~/shared/export-file';
import { countOf, today } from '~/shared/lib';
import { Button, toast, usePending } from '~/shared/ui';

export function ExportButton() {
  const [pending, run] = usePending();

  async function download() {
    const { count, csv } = await request<{ count: number; csv: string }>('/api/export');
    if (count === 0) {
      toast.info('Todavía no tienes movimientos para descargar');
      return;
    }
    await saveFile(`nuvora-${today()}.csv`, csv);
    toast.success('Archivo listo', { detail: countOf(count, 'movimiento', 'movimientos') });
  }

  return (
    <Button
      label={pending ? 'Un momento…' : 'Descargar'}
      disabled={pending}
      onPress={() => run(download)}
    />
  );
}
