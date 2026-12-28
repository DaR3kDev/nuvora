import { AccountSymbol, accountTypeLabels, useAccounts } from '~/entities/account';
import { useMoney } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import {
  Button,
  EmptyState,
  List,
  ListRow,
  Loaded,
  LoadStatus,
  RowIcon,
  StaleNotice,
  TabScreen,
  Text,
  Total,
} from '~/shared/ui';

export function AccountsPage() {
  const money = useMoney();
  const navigation = useAppNavigation();
  const open = (id: string) => navigation.navigate('Account', { id });
  const accounts = useAccounts();
  const { data, error, refetch } = accounts;

  return (
    <TabScreen
      title="Cuentas"
      action={
        data?.length !== 0 && (
          <Button label="Crear" variant="secondary" onPress={() => open('new')} />
        )
      }
    >
      <StaleNotice queries={[accounts]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          {data.length > 1 && (
            <Total
              label="Total en tus cuentas"
              amount={money(data.reduce((sum, { balance }) => sum + balance, 0))}
            />
          )}
          {data.length === 0 ? (
            <EmptyState
              title="Aún no tienes cuentas"
              detail="Crea una por cada lugar donde guardas dinero: efectivo, banco o tarjeta."
              action={{ label: 'Crear cuenta', onPress: () => open('new') }}
            />
          ) : (
            <List>
              {data.map(({ id, name, type, balance, reserved }) => (
                <ListRow
                  key={id}
                  title={name}
                  leading={
                    <RowIcon>
                      <AccountSymbol type={type} />
                    </RowIcon>
                  }
                  detail={
                    reserved > 0
                      ? `Disponible ${money(balance - reserved)}`
                      : // Many people name an account after its type: once is enough.
                        accountTypeLabels[type] === name
                        ? undefined
                        : accountTypeLabels[type]
                  }
                  trailing={
                    <Text variant="amount" color={balance < 0 ? 'expense' : 'text'}>
                      {money(balance)}
                    </Text>
                  }
                  onPress={() => open(id)}
                />
              ))}
            </List>
          )}
          {data.length > 1 && (
            <Button
              label="Transferir entre cuentas"
              variant="secondary"
              onPress={() => navigation.navigate('Transaction', { id: 'new', type: 'transfer' })}
            />
          )}
        </Loaded>
      )}
    </TabScreen>
  );
}
