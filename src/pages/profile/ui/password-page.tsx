import { PasswordForm } from '~/features/edit-profile';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen } from '~/shared/ui';

export function PasswordPage({ navigation }: ScreenProps<'Password'>) {
  return (
    <FormScreen>
      <PasswordForm onDone={navigation.goBack} />
    </FormScreen>
  );
}
