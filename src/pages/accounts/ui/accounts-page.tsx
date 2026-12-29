import { useState } from 'react';

import {
  type Account,
  AccountSymbol,
  accountTypeLabels,
  BankCard,
  useAccounts,
} from '~/entities/account';
import { countOf, useMoney } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import {
  Arrive,
  Button,
  CardGrid,
  Columns,
  Disclosure,
  EmptyState,
  Landscape,
  List,
  ListRow,
  Loaded,
  LoadStatus,
  Press,
  RowIcon,
  StaleNotice,
  TabScreen,
  Text,
  Total,
  useScreenSize,
} from '~/shared/ui';

export function AccountsPage() {
  const navigation = useAppNavigation();
  const open = (id: string) => navigation.navigate('Account', { id });
  const accounts = useAccounts();
  const { data: all, error, refetch } = accounts;
  const data = all?.filter(({ archived }) => !archived);
  const archived = all?.filter((account) => account.archived) ?? [];
  const cards = data?.filter(({ type }) => type === 'card') ?? [];
  const others = data?.filter(({ type }) => type !== 'card') ?? [];
  // With nothing else, the cards do not leave the first column empty.
  const cardsBeside = useScreenSize().columns && others.length > 0;
  const total = data && data.length > 1 && (
    <Total
      label="Total en tus cuentas"
      amount={data.reduce((sum, { balance }) => sum + balance, 0)}
    />
  );
  const cardButtons = cards.map((account, index) => (
    <Arrive key={account.id} index={others.length + index}>
      <CardButton account={account} />
    </Arrive>
  ));
  const [showing, setShowing] = useState(false);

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
          {data.length === 0 && (
            <EmptyState
              picture={<Landscape place="valley" />}
              title="Aún no tienes cuentas"
              detail="Crea una por cada lugar donde guardas dinero: efectivo, banco o tarjeta."
              action={{ label: 'Crear cuenta', onPress: () => open('new') }}
            />
          )}
          <Columns
            main={
              <>
                {total}
                {others.length > 0 && <AccountList accounts={others} />}
                {cards.length > 0 && !cardsBeside && <CardGrid>{cardButtons}</CardGrid>}
              </>
            }
            aside={cards.length > 0 && cardsBeside && cardButtons}
            end={
              <>
                {data.length > 1 && (
                  <Button
                    label="Transferir entre cuentas"
                    variant="secondary"
                    onPress={() =>
                      navigation.navigate('Transaction', { id: 'new', type: 'transfer' })
                    }
                  />
                )}
                {archived.length > 0 && (
                  <Disclosure
                    title="Archivadas"
                    detail={countOf(archived.length, 'cuenta', 'cuentas')}
                    open={showing}
                    onToggle={() => setShowing(!showing)}
                  >
                    <AccountList accounts={archived} />
                  </Disclosure>
                )}
              </>
            }
          />
        </Loaded>
      )}
    </TabScreen>
  );
}

function CardButton({ account }: { account: Account }) {
  const navigation = useAppNavigation();
  return (
    <Press onPress={() => navigation.navigate('AccountDetail', { id: account.id })}>
      <BankCard account={account} />
    </Press>
  );
}

function AccountList({ accounts }: { accounts: Account[] }) {
  const money = useMoney();
  const navigation = useAppNavigation();
  const detailOf = ({ name, type, balance, reserved, creditLimit }: Account) => {
    if (reserved > 0) return `Disponible ${money(balance - reserved)}`;
    if (creditLimit !== null) return `Te quedan ${money(creditLimit + balance)}`;
    // Many people name an account after its type: once is enough.
    return accountTypeLabels[type] === name ? undefined : accountTypeLabels[type];
  };
  return (
    <List>
      {accounts.map((account) => (
        <ListRow
          key={account.id}
          title={account.name}
          leading={
            <RowIcon>
              <AccountSymbol type={account.type} />
            </RowIcon>
          }
          detail={detailOf(account)}
          trailing={
            <Text variant="amount" color={account.balance < 0 ? 'expense' : 'text'}>
              {money(account.balance)}
            </Text>
          }
          onPress={() => navigation.navigate('AccountDetail', { id: account.id })}
        />
      ))}
    </List>
  );
}
