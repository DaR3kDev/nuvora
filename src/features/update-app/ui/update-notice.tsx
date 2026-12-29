import { useEffect } from 'react';
import { AppState, View } from 'react-native';

import { checkForUpdate, postponeUpdate, useAppUpdate } from '~/entities/app-update';
import { useAppNavigation } from '~/shared/navigation';
import { Appear, Button, Card, Text } from '~/shared/ui';

/** Says that there is a new version, on the first screen. It looks for it by itself. */
export function UpdateNotice() {
  const navigation = useAppNavigation();
  const { release, postponed } = useAppUpdate();
  useEffect(() => {
    checkForUpdate();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkForUpdate();
    });
    return () => subscription.remove();
  }, []);
  if (!release || release.version === postponed) return null;
  return (
    <Appear>
      <Card>
        <View className="gap-4">
          <View>
            <Text variant="strong">Hay una versión nueva de Nuvora</Text>
            <Text variant="small" color="textSecondary">
              Mira qué trae la {release.version} e instálala desde aquí
            </Text>
          </View>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button label="Ahora no" variant="secondary" onPress={postponeUpdate} />
            </View>
            <View className="flex-1">
              <Button label="Ver" onPress={() => navigation.navigate('Update')} />
            </View>
          </View>
        </View>
      </Card>
    </Appear>
  );
}
