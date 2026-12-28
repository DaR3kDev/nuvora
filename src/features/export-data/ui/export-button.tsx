import { useState } from 'react';

import { request } from '~/shared/api';
import { saveFile } from '~/shared/export-file';
import { today } from '~/shared/lib';
import { Button, toast } from '~/shared/ui';

export function ExportButton() {
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    try {
      const { count, csv } = await request<{ count: number; csv: string }>('/api/export');
      if (count > 0) await saveFile(`nuvora-${today()}.csv`, csv);
      if (count === 0) toast.info('Todavía no tienes movimientos para descargar');
      else {
        toast.success('Archivo listo', {
          detail: count === 1 ? '1 movimiento' : `${count} movimientos`,
        });
      }
    } catch (reason) {
      toast.error((reason as Error).message);
    }
    setPending(false);
  }

  return <Button label={pending ? 'Un momento…' : 'Descargar'} disabled={pending} onPress={save} />;
}
