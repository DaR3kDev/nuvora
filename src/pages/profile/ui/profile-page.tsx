import { View } from 'react-native';

import { canLock, useLock } from '~/entities/app-lock';
import { hasHomeWidgets } from '~/entities/home-widgets';
import { useSession } from '~/entities/session';
import { SignOutButton } from '~/features/sign-out';
import { useAppNavigation } from '~/shared/navigation';
import { FormScreen, List, ListRow, Text } from '~/shared/ui';

export function ProfilePage() {
  const navigation = useAppNavigation();
  const { user } = useSession();
  const { settings } = useLock(user?.id);

  return (
    <FormScreen>
      <View>
        <Text variant="heading">{user?.name}</Text>
        <Text color="textSecondary">{user?.email}</Text>
      </View>
      <List>
        <ListRow
          title="Categorías"
          detail="Cómo se agrupan tus ingresos y gastos"
          onPress={() => navigation.navigate('Categories')}
        />
        {canLock && (
          <ListRow
            title="Bloqueo de la app"
            detail="Huella, rostro o PIN"
            trailing={<Text color="textSecondary">{settings ? 'Activado' : 'Desactivado'}</Text>}
            onPress={() => navigation.navigate('Security')}
          />
        )}
        {hasHomeWidgets && (
          <ListRow
            title="Widgets"
            detail="Qué se ve en la pantalla de inicio"
            onPress={() => navigation.navigate('Widgets')}
          />
        )}
      </List>
      <SignOutButton />
    </FormScreen>
  );
}
