import IconSearch from '@tabler/icons-react-native/IconSearch';
import IconX from '@tabler/icons-react-native/IconX';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import {
  type SearchFilters,
  type SearchKind,
  type TransactionSearch,
  useTransactionSearch,
} from '~/entities/transaction';
import { countOf, useMoney } from '~/shared/lib';
import {
  Choices,
  Disclosure,
  EmptyState,
  FormMoneyField,
  FormOptionalDateField,
  FormScreen,
  Icon,
  IconButton,
  Loaded,
  LoadStatus,
  Settling,
  Text,
  TextField,
} from '~/shared/ui';
import { TransactionList, withTransfers } from '~/widgets/transaction-list';

/** Long enough not to ask for every letter. */
const PAUSE = 300;

const kinds = [
  { value: 'all', label: 'Todos' },
  { value: 'expense', label: 'Gastos' },
  { value: 'income', label: 'Ingresos' },
  { value: 'transfer', label: 'Transferencias' },
] as const;

export function SearchPage() {
  const [text, setText] = useState('');
  const [asked, setAsked] = useState<{ text: string; filters: SearchFilters }>({
    text: '',
    filters: {},
  });
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<SearchKind | 'all'>('all');
  const { control } = useForm({ defaultValues: { from: '', to: '', min: 0, max: 0 } });
  const [from, to, min, max] = useWatch({ control, name: ['from', 'to', 'min', 'max'] });
  useEffect(() => {
    const filters: SearchFilters = {
      kind: kind === 'all' ? undefined : kind,
      from: from || undefined,
      to: to || undefined,
      min: min || undefined,
      max: max || undefined,
    };
    const timer = setTimeout(() => setAsked({ text: text.trim(), filters }), PAUSE);
    return () => clearTimeout(timer);
  }, [text, kind, from, to, min, max]);
  const active = Object.values(asked.filters).filter(Boolean).length;
  const { data, error, refetch, isPlaceholderData } = useTransactionSearch(
    asked.text,
    asked.filters,
  );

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
      <Disclosure
        title="Filtros"
        detail={
          active === 0
            ? 'Tipo, fechas y valor'
            : countOf(active, 'filtro activo', 'filtros activos')
        }
        open={open}
        onToggle={() => setOpen(!open)}
      >
        <Choices label="Tipo" options={kinds} value={kind} onChange={setKind} />
        <FormOptionalDateField control={control} name="from" label="Desde" />
        <FormOptionalDateField control={control} name="to" label="Hasta" />
        <FormMoneyField control={control} name="min" label="Valor mínimo" />
        <FormMoneyField control={control} name="max" label="Valor máximo" />
      </Disclosure>
      {(asked.text !== '' || active > 0) &&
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
  const { transactions, transfers, count, income, expense } = found;
  if (count + transfers.length === 0) {
    return (
      <EmptyState
        title="No encontramos nada"
        detail="Prueba con otra palabra, un valor u otros filtros."
      />
    );
  }
  const totals = [
    count > 0 && countOf(count, 'movimiento', 'movimientos'),
    expense > 0 && `salieron ${money(expense)}`,
    income > 0 && `entraron ${money(income)}`,
    transfers.length > 0 && countOf(transfers.length, 'transferencia', 'transferencias'),
  ];
  return (
    <>
      <Text color="textSecondary" accessibilityLiveRegion="polite" className="pb-6">
        {totals.filter(Boolean).join(', ')}
      </Text>
      <TransactionList transactions={withTransfers(transactions, transfers)} />
      {count > transactions.length && (
        <Text variant="small" color="textSecondary" className="pt-6">
          Se muestran los {transactions.length} movimientos más recientes. Escribe algo más para
          afinar.
        </Text>
      )}
    </>
  );
}
