import { Stack } from 'expo-router';

import { hasHomeWidgets, useWidgetSettings } from '~/entities/home-widgets';
import { useSession } from '~/entities/session';
import { FavoritePockets, TopicSwitches } from '~/features/choose-widget-data';
import { EmptyState, FormScreen, Text } from '~/shared/ui';

export function WidgetsPage() {
  const { user } = useSession();
  return (
    <FormScreen>
      <Stack.Screen options={{ title: 'Widgets' }} />
      {!hasHomeWidgets ? (
        <EmptyState
          title="Disponible en Android"
          detail="Los widgets funcionan en la app de Nuvora instalada en un teléfono Android."
        />
      ) : (
        user && <Settings userId={user.id} />
      )}
    </FormScreen>
  );
}

function Settings({ userId }: { userId: string }) {
  const settings = useWidgetSettings(userId);
  return (
    <>
      <Text color="textSecondary">
        Elige qué datos pueden salir en la pantalla de inicio de tu teléfono. Quien la vea podrá
        leerlos sin abrir Nuvora, aunque tengas activado el bloqueo.
      </Text>
      <TopicSwitches settings={settings} />
      {settings.shown.includes('favorites') && <FavoritePockets settings={settings} />}
      <Text color="textSecondary">
        Para poner un widget, mantén presionada la pantalla de inicio y busca Nuvora en Widgets. Se
        actualizan cuando usas la app.
      </Text>
    </>
  );
}
