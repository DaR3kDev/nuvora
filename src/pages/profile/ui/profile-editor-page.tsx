import { useSession } from '~/entities/session';
import { ProfileForm } from '~/features/edit-profile';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen } from '~/shared/ui';

export function ProfileEditorPage({ navigation }: ScreenProps<'ProfileEditor'>) {
  const { user } = useSession();
  return <FormScreen>{user && <ProfileForm user={user} onDone={navigation.goBack} />}</FormScreen>;
}
