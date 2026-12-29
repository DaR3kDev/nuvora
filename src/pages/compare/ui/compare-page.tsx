import { useState } from 'react';
import { View } from 'react-native';
import { type History, useHistory } from '~/entities/history';
import { useCurrentMonth } from '~/entities/session';
import { formatMonth, useMoney } from '~/shared/lib';
import {
  Appear,
  Card,
  Choices,
  Columns,
  EmptyState,
  FormScreen,
  Loaded,
  LoadStatus,
  Section,
  StaleNotice,
  Text,
} from '~/shared/ui';

import { MonthBars } from './month-bars';

const kinds = [
  { value: 'expense', label: 'Gastos' },
  { value: 'income', label: 'Ingresos' },
] as const;
type Kind = (typeof kinds)[number]['value'];

export function ComparePage() {
  const history = useHistory(useCurrentMonth());
  const { data, error, refetch } = history;
  return (
    <FormScreen>
      <StaleNotice queries={[history]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          {data.months.every(({ income, expense }) => income === 0 && expense === 0) ? (
            <EmptyState
              title="Aún no hay qué comparar"
              detail="Cuando registres movimientos, verás aquí tus últimos seis meses."
            />
          ) : (
            <Comparison history={data} />
          )}
        </Loaded>
      )}
    </FormScreen>
  );
}

const nameOf = (month: string) => formatMonth(month).split(' ')[0].toLowerCase();

function Comparison({ history: { months, categories } }: { history: History }) {
  const money = useMoney();
  const last = months.length - 1;
  const [kind, setKind] = useState<Kind>('expense');
  const [chosen, setChosen] = useState(last);
  const total = months[chosen][kind];
  const before = chosen > 0 ? months[chosen - 1] : null;

  return (
    <Columns
      main={
        <>
          <Choices label="Comparar" options={kinds} value={kind} onChange={setKind} segmented />
          <Appear key={`${kind} ${chosen}`} className="gap-1">
            <Text color="textSecondary">{formatMonth(months[chosen].month)}</Text>
            <Text variant="display" adjustsFontSizeToFit numberOfLines={1}>
              {money(total)}
            </Text>
            {before && (
              <Text color="textSecondary">
                {before[kind] === 0 && total > 0
                  ? `En ${nameOf(before.month)} no anotaste ${kind === 'expense' ? 'gastos' : 'ingresos'}`
                  : `${describe(total - before[kind], money)} en ${nameOf(before.month)}`}
                {chosen === last && '. Este mes todavía no termina'}
              </Text>
            )}
          </Appear>
          <Card>
            <MonthBars
              months={months.map((month) => ({ month: month.month, total: month[kind] }))}
              chosen={chosen}
              onChoose={setChosen}
            />
          </Card>
        </>
      }
      aside={
        kind === 'expense' &&
        before && (
          <CategoryChanges categories={categories} chosen={chosen} before={nameOf(before.month)} />
        )
      }
    />
  );
}

function describe(change: number, money: (amount: number) => string) {
  if (change === 0) return 'Igual que';
  return change > 0 ? `${money(change)} más que` : `${money(-change)} menos que`;
}

type ChangesProps = { categories: History['categories']; chosen: number; before: string };

/** The categories whose spending changed the most come first. */
function CategoryChanges({ categories, chosen, before }: ChangesProps) {
  const money = useMoney();
  const changes = categories
    .map(({ id, name, totals }) => ({
      id,
      name,
      total: totals[chosen],
      change: totals[chosen] - totals[chosen - 1],
    }))
    .filter(({ total, change }) => total > 0 || change !== 0)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  if (changes.length === 0) return null;
  return (
    <Section title={`Qué cambió frente a ${before}`}>
      <Card>
        <View className="gap-4">
          {changes.map(({ id, name, total, change }) => (
            <View key={id} className="flex-row items-center gap-3">
              <View className="flex-1">
                <Text numberOfLines={1}>{name}</Text>
                <Text variant="small" color="textSecondary">
                  {change === total && total > 0
                    ? `Nada en ${before}`
                    : change === 0
                      ? 'Igual'
                      : change > 0
                        ? `${money(change)} más`
                        : `${money(-change)} menos`}
                </Text>
              </View>
              <Text variant="amount">{money(total)}</Text>
            </View>
          ))}
        </View>
      </Card>
    </Section>
  );
}
