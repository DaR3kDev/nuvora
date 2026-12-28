import { View } from 'react-native';

import { type Account, BankCard } from '~/entities/account';
import { useMoney } from '~/shared/lib';
import { Amount, Text } from '~/shared/ui';

import { CardDetails } from './card-details';

/** What an account has, or what a credit card owes and when to pay it. */
export function AccountBalance({ account }: { account: Account }) {
  const money = useMoney();
  const { type, balance, reserved } = account;
  if (type === 'card') {
    return (
      <>
        <BankCard account={account} />
        <CardDetails account={account} />
      </>
    );
  }
  return (
    <View>
      <Text color="textSecondary">Saldo</Text>
      <Amount variant="figure" value={balance} color={balance < 0 ? 'expense' : 'text'} />
      {reserved > 0 && (
        <Text color="textSecondary">
          {money(reserved)} en cajitas, {money(balance - reserved)} disponible
        </Text>
      )}
    </View>
  );
}
