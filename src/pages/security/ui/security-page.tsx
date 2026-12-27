import { Stack } from 'expo-router';
import { useState } from 'react';

import { canLock, useLock } from '~/entities/app-lock';
import { useSession } from '~/entities/session';
import { BiometricsSetting, DelaySetting, PinForm, TurnOffForm } from '~/features/set-up-lock';
import { Button, Card, EmptyState, FormScreen, Text } from '~/shared/ui';

type Editing = 'pin' | 'turn-off' | null;

export function SecurityPage() {
  const { user } = useSession();
  const { settings } = useLock(user?.id);
  const [editing, setEditing] = useState<Editing>(null);

  function content() {
    if (!canLock) {
      return (
        <EmptyState
          title="Disponible en el teléfono"
          detail="El bloqueo con huella, rostro o PIN funciona en la app para Android y iOS."
        />
      );
    }
    if (!user) return null;
    if (!settings) {
      return (
        <>
          <Text color="textSecondary">
            Pide un PIN propio al abrir Nuvora, aunque el teléfono ya esté desbloqueado. Después
            podrás usar también tu huella o rostro.
          </Text>
          <PinForm key="new" userId={user.id} hasPin={false} />
        </>
      );
    }
    if (editing !== null) {
      return (
        <>
          {editing === 'pin' ? (
            <PinForm key="change" userId={user.id} hasPin onDone={() => setEditing(null)} />
          ) : (
            <TurnOffForm onDone={() => setEditing(null)} />
          )}
          <Button label="Cancelar" variant="secondary" onPress={() => setEditing(null)} />
        </>
      );
    }
    return (
      <>
        <Card>
          <BiometricsSetting enabled={settings.biometrics} />
        </Card>
        <DelaySetting delay={settings.delay} />
        <Button label="Cambiar PIN" variant="secondary" onPress={() => setEditing('pin')} />
        <Button label="Quitar bloqueo" variant="danger" onPress={() => setEditing('turn-off')} />
      </>
    );
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: 'Bloqueo de la app' }} />
      {content()}
    </FormScreen>
  );
}
