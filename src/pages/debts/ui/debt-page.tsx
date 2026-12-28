import { View } from 'react-native';

import { useAccounts } from '~/entities/account';
import { leftOf, useDebts } from '~/entities/debt';
import { formatDate, formatDay, useMoney, useToday } from '~/shared/lib';
import type { ScreenProps } from '~/shared/navigation';
import {
  Amount,
  Button,
  EmptyState,
  FormScreen,
  List,
  ListRow,
  Loaded,
  LoadStatus,
  ProgressBar,
  Section,
  StaleNotice,
  Text,
  useRecordHeader,
} from '~/shared/ui';

export function DebtPage({ route, navigation }: ScreenProps<'Debt'>) {
  const money = useMoney();
  const today = useToday();
  const { id } = route.params;
  const debts = useDebts();
  const accounts = useAccounts();
  const debt = debts.data?.find((one) => one.id === id);

  useRecordHeader(navigation, {
    title: debt?.person,
    editLabel: 'Editar deuda',
    onEdit: () => navigation.navigate('DebtEditor', { id }),
  });

  if (!debt) {
    return (
      <FormScreen>
        {debts.data ? (
          <EmptyState title="Esa deuda ya no existe" detail="Vuelve a la lista de deudas." />
        ) : (
          <LoadStatus error={debts.error?.message} onRetry={debts.refetch} />
        )}
      </FormScreen>
    );
  }

  const { kind, amount, paid, date, dueDate, note, payments } = debt;
  const left = leftOf(debt);
  const late = left > 0 && dueDate !== null && dueDate < today;
  const accountName = (accountId: string | null) =>
    accounts.data?.find((one) => one.id === accountId)?.name;

  return (
    <FormScreen>
      <StaleNotice queries={[debts]} />
      <Loaded>
        <View className="gap-4">
          <View>
            <Text color="textSecondary">
              {kind === 'owe' ? 'Te falta pagar' : 'Te falta recibir'}
            </Text>
            <Amount variant="figure" value={left} />
          </View>
          <ProgressBar percent={(paid / amount) * 100} label="Pagado" />
          <View>
            <Text color="textSecondary">
              Van {money(paid)} de {money(amount)}, desde el {formatDate(date)}
            </Text>
            {dueDate && left > 0 && (
              <Text color={late ? 'expense' : 'textSecondary'}>
                {late ? 'Venció' : 'Vence'} el {formatDate(dueDate)}
              </Text>
            )}
          </View>
          {note !== '' && <Text>{note}</Text>}
        </View>
        {left > 0 && (
          <Button
            label={kind === 'owe' ? 'Registrar abono' : 'Registrar lo que te pagaron'}
            onPress={() => navigation.navigate('DebtPayment', { id: 'new', debtId: id })}
          />
        )}
        <Section title="Abonos">
          {payments.length === 0 ? (
            <Text color="textSecondary">Todavía no hay abonos.</Text>
          ) : (
            <List>
              {payments.map((payment) => (
                <ListRow
                  key={payment.id}
                  title={formatDay(payment.date, today)}
                  detail={accountName(payment.accountId)}
                  trailing={<Text variant="amount">{money(payment.amount)}</Text>}
                  onPress={() => navigation.navigate('DebtPayment', { id: payment.id, debtId: id })}
                />
              ))}
            </List>
          )}
        </Section>
      </Loaded>
    </FormScreen>
  );
}
