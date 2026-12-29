import { useDevices } from '~/entities/session';
import { DeviceList } from '~/features/close-device';
import type { ScreenProps } from '~/shared/navigation';
import { Button, FormScreen, Loaded, LoadQueries, Text } from '~/shared/ui';

export function DevicesPage({ navigation }: ScreenProps<'Devices'>) {
  const devices = useDevices();
  if (!devices.data) {
    return (
      <FormScreen>
        <LoadQueries queries={[devices]} />
      </FormScreen>
    );
  }
  return (
    <FormScreen>
      <Loaded>
        <Text color="textSecondary">
          Tu cuenta está abierta aquí. Si no reconoces alguno, ciérralo y cambia tu contraseña.
        </Text>
        <DeviceList devices={devices.data} />
        <Text variant="small" color="textSecondary">
          Una sesión cerrada ya no puede cambiar nada, pero puede ver tus datos hasta cinco minutos
          más.
        </Text>
        <Button
          label="Cambiar contraseña"
          variant="secondary"
          onPress={() => navigation.navigate('Password')}
        />
      </Loaded>
    </FormScreen>
  );
}
