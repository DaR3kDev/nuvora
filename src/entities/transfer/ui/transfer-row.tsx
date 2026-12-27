import { useMoney } from '~/shared/lib';
import { ListRow, Text } from '~/shared/ui';

import type { Transfer } from '../model/transfer';

type Props = { transfer: Transfer; onPress: () => void };

/** In gray: the money only changed place. */
export function TransferRow({ transfer, onPress }: Props) {
  const money = useMoney();
  const { amount, fromName, toName, note } = transfer;
  const route = `De ${fromName} a ${toName}`;
  return (
    <ListRow
      title={note || 'Transferencia'}
      detail={route}
      trailing={
        <Text variant="amount" color="textSecondary">
          {money(amount)}
        </Text>
      }
      onPress={onPress}
    />
  );
}
