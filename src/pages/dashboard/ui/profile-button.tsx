import { StyleSheet } from 'react-native';

import { Avatar, useSession } from '~/entities/session';
import { useAppNavigation } from '~/shared/navigation';
import { Press } from '~/shared/ui';

/** The picture of the user, which opens their profile. */
export function ProfileButton() {
  const navigation = useAppNavigation();
  const { user } = useSession();
  if (!user) return null;
  return (
    <Press
      boxStyle={styles.profile}
      accessibilityLabel="Perfil"
      onPress={() => navigation.navigate('Profile')}
      className="size-12 items-center justify-center"
    >
      <Avatar name={user.name} image={user.image} size={34} />
    </Press>
  );
}

const styles = StyleSheet.create({
  // The picture, and not the space to press it, lines up with the edge.
  profile: { marginRight: -7 },
});
