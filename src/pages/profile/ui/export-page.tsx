import { ExportButton } from '~/features/export-data';
import { FormScreen, Text } from '~/shared/ui';

export function ExportPage() {
  return (
    <FormScreen>
      <Text color="textSecondary">
        Crea un archivo con todos tus ingresos, gastos, transferencias, deudas y movimientos de
        cajitas. Se abre en Excel o en Hojas de cálculo de Google.
      </Text>
      <ExportButton />
      <Text variant="small" color="textSecondary">
        El archivo no tiene contraseña: guárdalo donde solo tú puedas verlo.
      </Text>
    </FormScreen>
  );
}
