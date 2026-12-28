import { hasHomeWidgets, useWidgetSettings } from '~/entities/home-widgets';
import { useSession } from '~/entities/session';
import { FavoritePockets, TopicSwitches } from '~/features/choose-widget-data';
import { EmptyState, FormScreen, Glide, Text } from '~/shared/ui';
import { WidgetPreviews } from '~/widgets/home-screen';

export function WidgetsPage() {
  const { user } = useSession();
  return (
    <FormScreen>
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
        leerlos sin abrir Nuvora, aunque tengas activado el bloqueo. Si ocultas los valores en
        Personalizar, aquí tampoco se ven.
      </Text>
      <TopicSwitches settings={settings} />
      {settings.shown.includes('favorites') && (
        <Glide>
          <FavoritePockets settings={settings} />
        </Glide>
      )}
      <WidgetPreviews userId={userId} />
      <Glide>
        <Text color="textSecondary">
          Para poner un widget, mantén presionada la pantalla de inicio y busca Nuvora en Widgets.
          Al tocarlo se abre esa parte de la app, y si lo mantienes presionado puedes cambiarle el
          tamaño. Se actualizan cuando usas Nuvora.
        </Text>
      </Glide>
    </>
  );
}
