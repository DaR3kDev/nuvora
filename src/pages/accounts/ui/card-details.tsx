import { View } from 'react-native';

import { type Account, useCardStatus } from '~/entities/account';
import { formatDayOfMonth, useMoney, useToday } from '~/shared/lib';
import { Card, Text } from '~/shared/ui';

/** What to pay and when. The card itself shows its limit. */
export function CardDetails({ account }: { account: Account }) {
  const money = useMoney();
  const today = useToday();
  const { id, creditLimit, cutoffDay } = account;
  const status = useCardStatus(id, cutoffDay !== null).data?.status;
  const late = status && status.toPay > 0 && status.paymentDate < today;

  if (creditLimit === null && cutoffDay === null) {
    return (
      <Text color="textSecondary">
        Edita la tarjeta y escribe su cupo y sus días de corte y pago. Nuvora te dirá cuánto pagar y
        cuándo.
      </Text>
    );
  }
  if (!status) return null;
  return (
    <Card>
      <View className="gap-3">
        <Line
          label={late ? 'Pago vencido' : 'Para pagar ahora'}
          value={money(status.toPay)}
          alert={Boolean(late)}
        />
        <Text variant="small" color="textSecondary">
          {status.toPay === 0
            ? 'Estás al día con el último extracto'
            : `${late ? 'Vencía' : 'Vence'} el ${formatDayOfMonth(status.paymentDate, today)}`}
        </Text>
        <Line label="En el próximo extracto" value={money(status.next)} />
        <Text variant="small" color="textSecondary">
          Corta el {formatDayOfMonth(status.nextCutoff, today)}. Son los valores de tus compras, sin
          intereses ni cuota de manejo.
        </Text>
      </View>
    </Card>
  );
}

function Line({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <View className="flex-row flex-wrap items-center gap-x-3">
      <Text className="grow">{label}</Text>
      <Text variant="amount" color={alert ? 'expense' : 'text'}>
        {value}
      </Text>
    </View>
  );
}
