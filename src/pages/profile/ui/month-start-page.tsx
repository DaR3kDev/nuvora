import { useSession } from '~/entities/session';
import { MonthStartForm } from '~/features/set-month-start';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen } from '~/shared/ui';

export function MonthStartPage({ navigation }: ScreenProps<'MonthStart'>) {
  const { user } = useSession();
  return (
    <FormScreen>
      {user && <MonthStartForm monthStart={user.monthStart ?? 1} onDone={navigation.goBack} />}
    </FormScreen>
  );
}
