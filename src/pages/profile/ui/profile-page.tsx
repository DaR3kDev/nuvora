import IconAppWindow from '@tabler/icons-react-native/IconAppWindow';
import IconBell from '@tabler/icons-react-native/IconBell';
import IconChartBar from '@tabler/icons-react-native/IconChartBar';
import IconChartPie from '@tabler/icons-react-native/IconChartPie';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import IconDownload from '@tabler/icons-react-native/IconDownload';
import IconHelpCircle from '@tabler/icons-react-native/IconHelpCircle';
import IconKey from '@tabler/icons-react-native/IconKey';
import IconLock from '@tabler/icons-react-native/IconLock';
import IconPalette from '@tabler/icons-react-native/IconPalette';
import IconPencil from '@tabler/icons-react-native/IconPencil';
import IconRepeat from '@tabler/icons-react-native/IconRepeat';
import IconTags from '@tabler/icons-react-native/IconTags';
import IconTrash from '@tabler/icons-react-native/IconTrash';
import Constants from 'expo-constants';
import { View } from 'react-native';

import { canLock, useLock } from '~/entities/app-lock';
import { hasHomeWidgets } from '~/entities/home-widgets';
import { canRemind } from '~/entities/reminders';
import { Avatar, useSession } from '~/entities/session';
import { SignOutButton } from '~/features/sign-out';
import { formatMonth, monthOf } from '~/shared/lib';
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
  const since = monthOf(new Date(user.createdAt));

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
            icon={IconHelpCircle}
            title="Cómo funciona"
            detail="Cuentas, cajitas y lo que queda libre"
            onPress={() => navigation.navigate('Help')}
          />
          <Item
            icon={IconPalette}
            title="Personalizar"
            detail="Tema, colores, Inicio y cajitas"
            onPress={() => navigation.navigate('Personalize')}
          />
          {canRemind && (
            <Item
              icon={IconBell}
              title="Recordatorios"
              detail="Pagos próximos y gastos del día"
              onPress={() => navigation.navigate('Reminders')}
            />
          )}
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
            icon={IconRepeat}
            title="Movimientos que se repiten"
            detail="Arriendo, servicios, salario"
            onPress={() => navigation.navigate('RecurringList')}
          />
          <Item
            icon={IconTags}
            title="Categorías"
            detail="Grupos de ingresos y gastos"
            onPress={() => navigation.navigate('Categories')}
          />
          <Item
            icon={IconChartBar}
            title="Comparar meses"
            detail="Tus últimos seis meses"
            onPress={() => navigation.navigate('Compare')}
          />
        </List>
      </Section>
      <Section title="Seguridad y datos">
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
          <Item
            icon={IconDownload}
            title="Descargar datos"
            detail="Un archivo para Excel"
            onPress={() => navigation.navigate('ExportData')}
          />
          <Item
            icon={IconTrash}
            title="Eliminar cuenta"
            detail="Borra tu usuario y tus datos"
            onPress={() => navigation.navigate('DeleteAccount')}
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
