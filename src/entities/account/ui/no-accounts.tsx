import { useAppNavigation } from '~/shared/navigation';
import { EmptyState } from '~/shared/ui';

/** For what needs an account before it can start. `detail` says why. */
export function NoAccounts({
  detail = 'Cada movimiento entra o sale de una cuenta.',
}: {
  detail?: string;
}) {
  const navigation = useAppNavigation();
  return (
    <EmptyState
      title="Primero crea una cuenta"
      detail={detail}
      action={{
        label: 'Crear cuenta',
        onPress: () => navigation.navigate('Account', { id: 'new' }),
      }}
    />
  );
}
