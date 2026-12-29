import { View } from 'react-native';

import { PartProgress, useChosenSalaryMonth } from '~/entities/salary-plan';
import { useAppNavigation } from '~/shared/navigation';
import { Appear, Card, List, ListRow, Section, Settling, Text } from '~/shared/ui';

const SHOWN = 4;

/** Left out while it loads or fails: the rest of the dashboard does not depend on it. */
export function SalarySection({ month }: { month: string }) {
  const navigation = useAppNavigation();
  const { data, isPlaceholderData } = useChosenSalaryMonth(month);
  if (!data) return null;
  if (!data.plan) {
    return (
      <Appear>
        <List>
          <ListRow
            title="Reparte tu salario"
            detail="Gastos, moto, ahorro: tú eliges las partes"
            onPress={() => navigation.navigate('SalaryEditor')}
          />
        </List>
      </Appear>
    );
  }
  return (
    <Appear>
      <Settling pending={isPlaceholderData}>
        <Section
          title="Reparto del salario"
          action={{
            label: data.parts.length > SHOWN ? `Ver las ${data.parts.length}` : 'Ver',
            onPress: () => navigation.navigate('Salary'),
          }}
        >
          {data.total === 0 ? (
            <Text color="textSecondary">
              Escribe tu salario o registra un ingreso para saber cuánto aportar a cada parte.
            </Text>
          ) : (
            <Card>
              <View className="gap-5">
                {data.parts.slice(0, SHOWN).map((part) => (
                  <PartProgress key={part.id} part={part} />
                ))}
              </View>
            </Card>
          )}
        </Section>
      </Settling>
    </Appear>
  );
}
