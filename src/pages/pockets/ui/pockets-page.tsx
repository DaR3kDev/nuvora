import { router } from 'expo-router';

import { type Pocket, PocketProgress, pocketStatusLabels, usePockets } from '~/entities/pocket';
import { formatMoney } from '~/shared/lib';
import {
  Button,
  EmptyState,
  List,
  ListRow,
  LoadStatus,
  Section,
  StaleNotice,
  TabScreen,
  Text,
} from '~/shared/ui';

export function PocketsPage() {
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
          onPress={() => router.push({ pathname: '/pocket/edit/[id]', params: { id: 'new' } })}
        />
      }
    >
      <StaleNotice queries={[pockets]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <>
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
        </>
      )}
    </TabScreen>
  );
}

function PocketList({ pockets }: { pockets: Pocket[] }) {
  return (
    <List>
      {pockets.map(({ id, name, accountName, status, balance, goalAmount }) => (
        <ListRow
          key={id}
          title={name}
          detail={
            status === 'active' ? accountName : `${accountName}, ${pocketStatusLabels[status]}`
          }
          trailing={<Text variant="amount">{formatMoney(balance)}</Text>}
          footer={<PocketProgress balance={balance} goalAmount={goalAmount} />}
          onPress={() => router.push({ pathname: '/pocket/[id]', params: { id } })}
        />
      ))}
    </List>
  );
}
