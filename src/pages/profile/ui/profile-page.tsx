import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import IconPencil from '@tabler/icons-react-native/IconPencil';
import Constants from 'expo-constants';
import { View } from 'react-native';

import { useLock } from '~/entities/app-lock';
import { useAppUpdate } from '~/entities/app-update';
import { Avatar, useSession } from '~/entities/session';
import { SignOutButton } from '~/features/sign-out';
import { formatMonth, monthOf } from '~/shared/lib';
import { type RootParams, useAppNavigation } from '~/shared/navigation';
import {
  Columns,
  FormScreen,
  Icon,
  IconButton,
  type IconComponent,
  List,
  ListRow,
  Section,
  Text,
} from '~/shared/ui';

import { optionGroups } from './options';

export function ProfilePage() {
  const navigation = useAppNavigation();
  const { user } = useSession();
  const { settings } = useLock(user?.id);
  const { release } = useAppUpdate();
  if (!user) return null;
  const since = monthOf(new Date(user.createdAt));

  /** How some of them are now. */
  const states: { [Name in keyof RootParams]?: string } = {
    MonthStart: `Día ${user.monthStart ?? 1}`,
    Update: release ? `Nueva: ${release.version}` : undefined,
    Security: settings ? 'Activado' : 'Desactivado',
  };
  const [yours, money, safety] = optionGroups.map(({ title, items }) => (
    <Section key={title} title={title}>
      <List>
        {items
          .filter(({ shown = true }) => shown)
          .map(({ screen, ...item }) => (
            <Item
              key={screen}
              {...item}
              state={states[screen]}
              onPress={() => navigation.navigate(screen)}
            />
          ))}
      </List>
    </Section>
  ));
  return (
    <FormScreen>
      <Columns
        main={
          <>
            <View className="flex-row items-center gap-4">
              <Avatar name={user.name} image={user.image} size={64} />
              <View className="flex-1">
                <Text variant="heading" numberOfLines={2} accessibilityRole="header">
                  {user.name}
                </Text>
                <Text color="textSecondary" numberOfLines={1}>
                  {user.username ?? user.email}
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
            {yours}
          </>
        }
        aside={money}
        end={
          <>
            {safety}
            <SignOutButton />
            <Text variant="small" color="textSecondary" className="text-center">
              Nuvora {Constants.expoConfig?.version}
            </Text>
          </>
        }
      />
    </FormScreen>
  );
}

type ItemProps = {
  icon: IconComponent;
  title: string;
  /** How it is now. */
  state?: string;
  onPress: () => void;
};

function Item({ icon, state, ...row }: ItemProps) {
  return (
    <ListRow
      {...row}
      leading={<Icon icon={icon} size={22} color="textSecondary" />}
      trailing={
        <View className="flex-row items-center gap-2">
          {state && (
            <Text variant="small" color="textSecondary">
              {state}
            </Text>
          )}
          <Icon icon={IconChevronRight} size={18} color="textSecondary" />
        </View>
      }
    />
  );
}
