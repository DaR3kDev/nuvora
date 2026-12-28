import { View } from 'react-native';
import {
  type Pocket,
  PocketBox,
  PocketProgress,
  pocketStatusLabels,
  usePockets,
} from '~/entities/pocket';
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
  Total,
} from '~/shared/ui';

import { PocketGrid } from './pocket-grid';

export function PocketsPage() {
  const money = useMoney();
  const navigation = useAppNavigation();
  const pockets = usePockets();
  const { data, error, refetch } = pockets;
  const current = data?.filter(({ status }) => status !== 'archived') ?? [];
  const create = () => navigation.navigate('PocketEditor', { id: 'new' });
  const archived = data?.filter(({ status }) => status === 'archived') ?? [];

  return (
    <TabScreen
      title="Cajitas"
      action={current.length > 0 && <Button label="Crear" variant="secondary" onPress={create} />}
    >
      <StaleNotice queries={[pockets]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          {current.length === 0 ? (
            <EmptyState
              picture={
                <View className="w-32">
                  <PocketBox id="" balance={40} goalAmount={100} tone={0.72} height={124} />
                </View>
              }
              title="Aparta dinero para lo que quieres"
              detail="Una cajita se llena poco a poco hasta su meta. El dinero sigue en tu cuenta, pero deja de contar como libre para gastar."
              action={{ label: 'Crear cajita', onPress: create }}
            />
          ) : (
            <>
              <Total
                label="Apartado en cajitas"
                amount={money(current.reduce((sum, { balance }) => sum + balance, 0))}
              />
              <PocketGrid pockets={current} />
            </>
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
