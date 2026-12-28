import IconSearch from '@tabler/icons-react-native/IconSearch';
import IconX from '@tabler/icons-react-native/IconX';
import { useEffect, useState } from 'react';

import { type TransactionSearch, useTransactionSearch } from '~/entities/transaction';
import { useMoney } from '~/shared/lib';
import {
  EmptyState,
  FormScreen,
  Icon,
  IconButton,
  Loaded,
  LoadStatus,
  Settling,
  Text,
  TextField,
} from '~/shared/ui';
import { TransactionList } from '~/widgets/transaction-list';

/** Long enough not to ask for every letter. */
const PAUSE = 300;

export function SearchPage() {
  const [text, setText] = useState('');
  const [asked, setAsked] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setAsked(text.trim()), PAUSE);
    return () => clearTimeout(timer);
  }, [text]);
  const { data, error, refetch, isPlaceholderData } = useTransactionSearch(asked);

  return (
    <FormScreen>
      <TextField
        label="Buscar"
        labelHidden
        placeholder="Mercado, taxi, 25.000"
        hint={text ? undefined : 'Por nota, categoría, cuenta o valor, en todos los meses'}
        leading={<Icon icon={IconSearch} size={20} color="textSecondary" />}
        trailing={
          text !== '' && (
            <IconButton
              label="Borrar"
              icon={IconX}
              size={20}
              color="textSecondary"
              onPress={() => setText('')}
            />
          )
        }
        value={text}
        onChangeText={setText}
        maxLength={60}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
      />
      {asked !== '' &&
        (!data ? (
          <LoadStatus error={error?.message} onRetry={refetch} />
        ) : (
          <Loaded>
            <Settling pending={isPlaceholderData}>
              <Results found={data} />
            </Settling>
          </Loaded>
        ))}
    </FormScreen>
  );
}

function Results({ found }: { found: TransactionSearch }) {
  const money = useMoney();
  const { transactions, count, income, expense } = found;
  if (count === 0) {
    return <EmptyState title="No encontramos nada" detail="Prueba con otra palabra o un valor." />;
  }
  const totals = [
    count === 1 ? '1 movimiento' : `${count} movimientos`,
    expense > 0 && `salieron ${money(expense)}`,
    income > 0 && `entraron ${money(income)}`,
  ];
  return (
    <>
      <Text color="textSecondary" accessibilityLiveRegion="polite" className="pb-6">
        {totals.filter(Boolean).join(', ')}
      </Text>
      <TransactionList transactions={transactions} />
      {count > transactions.length && (
        <Text variant="small" color="textSecondary" className="pt-6">
          Se muestran los {transactions.length} más recientes. Escribe algo más para afinar.
        </Text>
      )}
    </>
  );
}
