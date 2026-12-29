import { useEffect } from 'react';
import { AppState } from 'react-native';

import { checkForUpdate, postponeUpdate, useAppUpdate, watchUpdates } from '~/entities/app-update';
import { useAppNavigation } from '~/shared/navigation';
import { usePreferences } from '~/shared/preferences';
import { RabbitCard } from '~/shared/ui';

/** Says that there is a new version, on the first screen. It looks for it by itself. */
export function UpdateNotice() {
  const navigation = useAppNavigation();
  const { release, postponed } = useAppUpdate();
  const announceUpdates = usePreferences((preferences) => preferences.announceUpdates);
  useEffect(() => {
    // Without it, the first screen still says it.
    watchUpdates(announceUpdates).catch(() => {});
  }, [announceUpdates]);
  useEffect(() => {
    checkForUpdate();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkForUpdate();
    });
    return () => subscription.remove();
  }, []);
  if (!release || release.version === postponed) return null;
  return (
    <RabbitCard
      face="party"
      title="Hay una versión nueva de Nuvora"
      detail={`Mira qué trae la ${release.version} e instálala desde aquí`}
      actions={[
        { label: 'Ahora no', secondary: true, onPress: postponeUpdate },
        { label: 'Ver', onPress: () => navigation.navigate('Update') },
      ]}
    />
  );
}
