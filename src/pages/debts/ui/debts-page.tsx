import { useState } from 'react';

import { type Debt, type DebtKind, leftOf, useDebts } from '~/entities/debt';
import { countOf, formatDayOfMonth, useMoney, useToday } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import {
  Button,
  Choices,
  Disclosure,
  EmptyState,
  FormScreen,
  Landscape,
  List,
  ListRow,
  Loaded,
  LoadStatus,
  ProgressBar,
  StaleNotice,
  Text,
  Total,
} from '~/shared/ui';

const kinds = [
  { value: 'owe', label: 'Debo' },
  { value: 'lent', label: 'Me deben' },
] as const;

const texts = {
  owe: {
    total: 'Debes en total',
    title: 'No debes nada',
    detail: 'Si alguien te presta dinero, anótalo aquí y registra cada abono hasta terminar.',
    action: 'Anotar una deuda',
  },
  lent: {
    total: 'Te deben en total',
    title: 'Nadie te debe',
    detail: 'Si prestas dinero, anótalo aquí para no olvidar quién te debe ni cuánto falta.',
    action: 'Anotar un préstamo',
  },
};

export function DebtsPage() {
  const navigation = useAppNavigation();
  const debts = useDebts();
  const [chosen, setChosen] = useState<DebtKind | null>(null);
  const [open, setOpen] = useState(false);
  const { data, error, refetch } = debts;
  const active = (which: DebtKind) =>
    data?.some((debt) => debt.kind === which && leftOf(debt) > 0) ?? false;
  // It opens where there is something pending.
  const kind = chosen ?? (active('lent') && !active('owe') ? 'lent' : 'owe');
  const text = texts[kind];
  const own = data?.filter((debt) => debt.kind === kind) ?? [];
  const pending = own.filter((debt) => leftOf(debt) > 0);
  const paid = own.filter((debt) => leftOf(debt) === 0);
  const create = () => navigation.navigate('DebtEditor', { id: 'new', kind });

  return (
    <FormScreen>
      <StaleNotice queries={[debts]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          <Choices label="Mostrar" options={kinds} value={kind} onChange={setChosen} segmented />
          {pending.length === 0 ? (
            <EmptyState
              picture={<Landscape place={kind === 'owe' ? 'summit' : 'trail'} />}
              title={text.title}
              detail={text.detail}
              action={{ label: text.action, onPress: create }}
            />
          ) : (
            <>
              <Total
                label={text.total}
                amount={pending.reduce((sum, debt) => sum + leftOf(debt), 0)}
              />
              <DebtList debts={pending} />
              <Button label={text.action} variant="secondary" onPress={create} />
            </>
          )}
          {paid.length > 0 && (
            <Disclosure
              title="Pagadas"
              detail={countOf(paid.length, 'deuda', 'deudas')}
              open={open}
              onToggle={() => setOpen(!open)}
            >
              <DebtList debts={paid} />
            </Disclosure>
          )}
        </Loaded>
      )}
    </FormScreen>
  );
}

function DebtList({ debts }: { debts: Debt[] }) {
  const money = useMoney();
  const today = useToday();
  const navigation = useAppNavigation();
  const detailOf = (debt: Debt) => {
    if (leftOf(debt) === 0) return 'Pagada';
    if (!debt.dueDate) return debt.note || undefined;
    const day = formatDayOfMonth(debt.dueDate, today);
    return debt.dueDate < today ? `Venció el ${day}` : `Vence el ${day}`;
  };
  return (
    <List>
      {debts.map((debt) => (
        <ListRow
          key={debt.id}
          title={debt.person}
          detail={detailOf(debt)}
          trailing={<Text variant="amount">{money(leftOf(debt) || debt.amount)}</Text>}
          footer={
            debt.paid > 0 && leftOf(debt) > 0 ? (
              <ProgressBar
                percent={(debt.paid / debt.amount) * 100}
                label={`Pagado de ${debt.person}`}
              />
            ) : undefined
          }
          onPress={() => navigation.navigate('Debt', { id: debt.id })}
        />
      ))}
    </List>
  );
}
