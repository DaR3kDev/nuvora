import { type Pocket, PocketProgress, pocketStatusLabels, usePockets } from '~/entities/pocket';
import { useMoney } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import {
  Button,
  EmptyState,
  List,
  ListRow,
  Loaded,
  LoadStatus,
  Section,
  StaleNotice,
  TabScreen,
  Text,
} from '~/shared/ui';

export function PocketsPage() {
  const navigation = useAppNavigation();
  const pockets = usePockets();
  const { data, error, refetch } = pockets;
  const current = data?.filter(({ status }) => status !== 'archived') ?? [];
  const archived = data?.filter(({ status }) => status === 'archived') ?? [];

  return (
    <TabScreen
      title="Cajitas"
      action={
        <Button
          label="Crear"
          variant="secondary"
          onPress={() => navigation.navigate('PocketEditor', { id: 'new' })}
        />
      }
    >
      <StaleNotice queries={[pockets]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          {current.length === 0 ? (
            <EmptyState
              title="Aparta dinero para lo que quieres"
              detail="Una cajita guarda parte del saldo de una cuenta para una meta. El dinero no sale de la cuenta."
            />
          ) : (
            <PocketList pockets={current} />
          )}
          {archived.length > 0 && (
            <Section title="Archivadas">
              <PocketList pockets={archived} />
            </Section>
          )}
        </Loaded>
      )}
    </TabScreen>
  );
}

function PocketList({ pockets }: { pockets: Pocket[] }) {
  const money = useMoney();
  const navigation = useAppNavigation();
  return (
    <List>
      {pockets.map(({ id, name, accountName, status, balance, goalAmount }) => (
        <ListRow
          key={id}
          title={name}
          detail={
            status === 'active' ? accountName : `${accountName}, ${pocketStatusLabels[status]}`
          }
          trailing={<Text variant="amount">{money(balance)}</Text>}
          footer={<PocketProgress balance={balance} goalAmount={goalAmount} />}
          onPress={() => navigation.navigate('Pocket', { id })}
        />
      ))}
    </List>
  );
}
