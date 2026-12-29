import { Pressable, View } from 'react-native';

import { type Budget, BudgetProgress, useChosenBudgets } from '~/entities/budget';
import { useMonth } from '~/features/select-month';
import { daysLeftIn, useMoney, useToday } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import {
  Arrive,
  Button,
  CardGrid,
  EmptyState,
  FormScreen,
  Landscape,
  Loaded,
  LoadStatus,
  MonthPicker,
  Settling,
  StaleNotice,
  Text,
} from '~/shared/ui';

export function BudgetsPage() {
  const navigation = useAppNavigation();
  const create = () => navigation.navigate('Budget', { id: 'new' });
  const { month, setMonth } = useMonth();
  const budgets = useChosenBudgets(month);
  const { data, error, refetch, isPlaceholderData } = budgets;

  return (
    <FormScreen>
      <StaleNotice queries={[budgets]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : data.length === 0 ? (
        <Loaded>
          <EmptyState
            picture={<Landscape place="valley" />}
            title="Ponle un tope a tus gastos"
            detail="Elige una categoría, como Mercado, y cuánto quieres gastar al mes. Nuvora te dice cuánto te queda."
            action={{ label: 'Crear presupuesto', onPress: create }}
          />
        </Loaded>
      ) : (
        <Loaded>
          <View>
            <MonthPicker month={month} onChange={setMonth} />
            <Totals budgets={data} />
          </View>
          <Settling pending={isPlaceholderData}>
            <BudgetCards budgets={data} month={month} />
          </Settling>
          <CardGrid>
            <Button label="Crear presupuesto" variant="secondary" onPress={create} />
          </CardGrid>
        </Loaded>
      )}
    </FormScreen>
  );
}

function Totals({ budgets }: { budgets: Budget[] }) {
  const money = useMoney();
  const sum = (key: 'spent' | 'limit') => budgets.reduce((total, one) => total + one[key], 0);
  return (
    <Text color="textSecondary">
      Gastaste {money(sum('spent'))} de {money(sum('limit'))} presupuestados
    </Text>
  );
}

function BudgetCards({ budgets, month }: { budgets: Budget[]; month: string }) {
  const navigation = useAppNavigation();
  const daysLeft = daysLeftIn(month, useToday());
  return (
    <CardGrid>
      {budgets.map((budget, index) => (
        <Arrive key={budget.id} index={index} className="grow">
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Budget', { id: budget.id })}
            className="grow rounded-2xl bg-popover p-4 hover:bg-secondary active:bg-secondary"
          >
            <BudgetProgress budget={budget} daysLeft={daysLeft} />
          </Pressable>
        </Arrive>
      ))}
    </CardGrid>
  );
}
