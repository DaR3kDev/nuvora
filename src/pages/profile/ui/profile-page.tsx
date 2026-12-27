import IconAppWindow from '@tabler/icons-react-native/IconAppWindow';
import IconChartPie from '@tabler/icons-react-native/IconChartPie';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import IconKey from '@tabler/icons-react-native/IconKey';
import IconLock from '@tabler/icons-react-native/IconLock';
import IconPalette from '@tabler/icons-react-native/IconPalette';
import IconPencil from '@tabler/icons-react-native/IconPencil';
import IconTags from '@tabler/icons-react-native/IconTags';
import Constants from 'expo-constants';
import { View } from 'react-native';

import { canLock, useLock } from '~/entities/app-lock';
import { hasHomeWidgets } from '~/entities/home-widgets';
import { Avatar, useSession } from '~/entities/session';
import { SignOutButton } from '~/features/sign-out';
import { formatMonth } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import {
  FormScreen,
  Icon,
  IconButton,
  type IconComponent,
  List,
  ListRow,
  Section,
  Text,
} from '~/shared/ui';

export function ProfilePage() {
  const navigation = useAppNavigation();
  const { user } = useSession();
  const { settings } = useLock(user?.id);
  if (!user) return null;
  const since = new Date(user.createdAt).toISOString().slice(0, 7);

  return (
    <FormScreen>
      <View className="flex-row items-center gap-4">
        <Avatar name={user.name} image={user.image} size={64} />
        <View className="flex-1">
          <Text variant="heading" numberOfLines={2} accessibilityRole="header">
            {user.name}
          </Text>
          <Text color="textSecondary" numberOfLines={1}>
            {user.email}
          </Text>
          <Text variant="small" color="textSecondary">
            Desde {formatMonth(since).toLowerCase()}
          </Text>
        </View>
        <IconButton
          label="Editar perfil"
          icon={IconPencil}
          onPress={() => navigation.navigate('ProfileEditor')}
        />
      </View>
      <Section title="Tu Nuvora">
        <List>
          <Item
            icon={IconPalette}
            title="Personalizar"
            detail="Tema, color y qué ver en Inicio"
            onPress={() => navigation.navigate('Personalize')}
          />
          {hasHomeWidgets && (
            <Item
              icon={IconAppWindow}
              title="Widgets"
              detail="Qué se ve en la pantalla de inicio"
              onPress={() => navigation.navigate('Widgets')}
            />
          )}
        </List>
      </Section>
      <Section title="Tu dinero">
        <List>
          <Item
            icon={IconChartPie}
            title="Reparto del salario"
            detail="Cuánto va a cada parte"
            onPress={() => navigation.navigate('Salary')}
          />
          <Item
            icon={IconTags}
            title="Categorías"
            detail="Cómo se agrupan tus ingresos y gastos"
            onPress={() => navigation.navigate('Categories')}
          />
        </List>
      </Section>
      <Section title="Seguridad">
        <List>
          {canLock && (
            <Item
              icon={IconLock}
              title="Bloqueo de la app"
              detail={settings ? 'Activado' : 'Desactivado'}
              onPress={() => navigation.navigate('Security')}
            />
          )}
          <Item
            icon={IconKey}
            title="Contraseña"
            detail="Con la que entras a tu cuenta"
            onPress={() => navigation.navigate('Password')}
          />
        </List>
      </Section>
      <SignOutButton />
      <Text variant="small" color="textSecondary" className="text-center">
        Nuvora {Constants.expoConfig?.version}
      </Text>
    </FormScreen>
  );
}

type ItemProps = { icon: IconComponent; title: string; detail: string; onPress: () => void };

function Item({ icon, ...row }: ItemProps) {
  return (
    <ListRow
      {...row}
      leading={<Icon icon={icon} size={22} color="textSecondary" />}
      trailing={<Icon icon={IconChevronRight} size={18} color="textSecondary" />}
    />
  );
}
