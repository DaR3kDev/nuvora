import { View } from 'react-native';

import {
  cancelDownload,
  formatSize,
  installUpdate,
  type Release,
  useAppUpdate,
} from '~/entities/app-update';
import { Button, FormError, ProgressBar, Text } from '~/shared/ui';

/** Downloads the new version and opens Android's installer. It goes on if the screen is left. */
export function InstallUpdate({ release }: { release: Release }) {
  const { percent, error } = useAppUpdate();
  if (percent !== null) {
    return (
      <View className="gap-4">
        <View className="gap-2">
          <Text>Descargando, {percent} %</Text>
          <ProgressBar percent={percent} label="Descarga de la versión nueva" />
          <Text variant="small" color="textSecondary">
            No cierres Nuvora hasta que termine
          </Text>
        </View>
        <Button label="Cancelar" variant="secondary" onPress={cancelDownload} />
      </View>
    );
  }
  return (
    <View className="gap-3">
      {error && <FormError message={error} />}
      <Button label="Actualizar" onPress={installUpdate} />
      <Text variant="small" color="textSecondary">
        Son {formatSize(release.size)}: es mejor con wifi. Tus datos y tu sesión se quedan como
        están.
      </Text>
    </View>
  );
}
