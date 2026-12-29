import { View } from 'react-native';

import { BudgetProgress, useChosenBudgets } from '~/entities/budget';
import { daysLeftIn, useToday } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { Appear, Card, Section, Settling } from '~/shared/ui';

const SHOWN = 3;

/** The ones closest to their limit. Left out without budgets, and while they load or fail. */
export function BudgetsSection({ month }: { month: string }) {
  const navigation = useAppNavigation();
  const daysLeft = daysLeftIn(month, useToday());
  const { data, isPlaceholderData } = useChosenBudgets(month);
  if (!data || data.length === 0) return null;
  return (
    <Appear>
      <Settling pending={isPlaceholderData}>
        <Section
          title="Presupuestos"
          action={{
            label: data.length > SHOWN ? `Ver los ${data.length}` : 'Ver',
            onPress: () => navigation.navigate('Budgets'),
          }}
        >
          <Card>
            <View className="gap-5">
              {data.slice(0, SHOWN).map((budget) => (
                <BudgetProgress key={budget.id} budget={budget} daysLeft={daysLeft} />
              ))}
            </View>
          </Card>
        </Section>
      </Settling>
    </Appear>
  );
}
