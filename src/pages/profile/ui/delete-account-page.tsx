import { DeleteUserForm } from '~/features/delete-user';
import type { ScreenProps } from '~/shared/navigation';
import { Button, FormScreen, Text } from '~/shared/ui';

export function DeleteAccountPage({ navigation }: ScreenProps<'DeleteAccount'>) {
  return (
    <FormScreen>
      <Text>
        Se borran para siempre tu usuario, tus cuentas, movimientos, deudas, cajitas y el reparto
        del salario, en todos tus dispositivos.
      </Text>
      <Button
        label="Descargar mis datos antes"
        variant="secondary"
        onPress={() => navigation.navigate('ExportData')}
      />
      <DeleteUserForm />
    </FormScreen>
  );
}
