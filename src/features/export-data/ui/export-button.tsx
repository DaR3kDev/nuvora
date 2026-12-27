import { useState } from 'react';
import { View } from 'react-native';

import { request } from '~/shared/api';
import { saveFile } from '~/shared/export-file';
import { today } from '~/shared/lib';
import { Appear, Button, FormError, Text } from '~/shared/ui';

type State = { pending: boolean; message: string | null; error: string | null };

export function ExportButton() {
  const [{ pending, message, error }, setState] = useState<State>({
    pending: false,
    message: null,
    error: null,
  });

  async function save() {
    setState({ pending: true, message: null, error: null });
    try {
      const { count, csv } = await request<{ count: number; csv: string }>('/api/export');
      if (count > 0) await saveFile(`nuvora-${today()}.csv`, csv);
      setState({
        pending: false,
        message:
          count === 0
            ? 'Todavía no tienes movimientos para descargar.'
            : `El archivo tiene ${count === 1 ? '1 movimiento' : `${count} movimientos`}.`,
        error: null,
      });
    } catch (reason) {
      setState({ pending: false, message: null, error: (reason as Error).message });
    }
  }

  return (
    <View className="gap-3">
      {error && <FormError message={error} />}
      <Button label={pending ? 'Un momento…' : 'Descargar'} disabled={pending} onPress={save} />
      {message && (
        <Appear>
          <Text color="textSecondary" accessibilityLiveRegion="polite">
            {message}
          </Text>
        </Appear>
      )}
    </View>
  );
}
