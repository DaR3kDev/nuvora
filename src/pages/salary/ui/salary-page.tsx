import { StyleSheet, View } from 'react-native';

import {
  PartProgress,
  type PartStatus,
  type SalaryMonth,
  useChosenSalaryMonth,
} from '~/entities/salary-plan';
import { useMonth } from '~/features/select-month';
import { useMoney } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { Spacing } from '~/shared/theme';
import {
  Button,
  Card,
  CardGrid,
  EmptyState,
  FormScreen,
  Landscape,
  List,
  ListRow,
  Loaded,
  LoadStatus,
  MonthPicker,
  Section,
  Settling,
  StaleNotice,
  Text,
} from '~/shared/ui';

export function SalaryPage() {
  const money = useMoney();
  const navigation = useAppNavigation();
  const edit = () => navigation.navigate('SalaryEditor');
  const { month, setMonth } = useMonth();
  const salary = useChosenSalaryMonth(month);
  const { data, error, refetch, isPlaceholderData } = salary;

  function content() {
    if (!data) {
      return (
        <>
          {error && <MonthPicker month={month} onChange={setMonth} />}
          <LoadStatus error={error?.message} onRetry={refetch} />
        </>
      );
    }
    if (!data.plan) {
      return (
        <Loaded>
          <EmptyState
            title="Reparte tu salario"
            detail="Pon las partes que quieras, como gastos personales, una moto o dinero disponible. Nuvora te dirá cómo va cada una."
            picture={<Landscape place="valley" />}
            action={{ label: 'Elegir el reparto', onPress: edit }}
          />
        </Loaded>
      );
    }
    return (
      <Loaded>
        <View>
          <MonthPicker month={month} onChange={setMonth} />
          <Text color="textSecondary">
            {data.total > 0
              ? `Repartes ${money(data.total)}${data.plan.salary === null ? ' de ingresos del mes' : ' de salario'}`
              : 'Aún no hay ingresos este mes. Registra tu salario o escríbelo en el reparto para saber cuánto aportar a cada parte.'}
          </Text>
        </View>
        <Settling pending={isPlaceholderData} style={styles.parts}>
          <CardGrid>
            {data.parts.map((part) => (
              <PartCard key={part.id} part={part} />
            ))}
          </CardGrid>
          <Unassigned data={data} />
        </Settling>
        <CardGrid>
          <Button label="Cambiar el reparto" variant="secondary" onPress={edit} />
        </CardGrid>
      </Loaded>
    );
  }

  return (
    <FormScreen>
      <StaleNotice queries={[salary]} />
      {content()}
    </FormScreen>
  );
}

function PartCard({ part }: { part: PartStatus }) {
  return (
    <Card>
      <View className="gap-2">
        <PartProgress part={part} />
        {part.pocketed > 0 && <Line name="Pasado a cajitas" amount={part.pocketed} />}
        {part.categories.map(({ id, name, total }) => (
          <Line key={id} name={name} amount={total} />
        ))}
      </View>
    </Card>
  );
}

function Line({ name, amount }: { name: string; amount: number }) {
  const money = useMoney();
  return (
    <View style={styles.line}>
      <Text variant="small" color="textSecondary" numberOfLines={1} style={styles.name}>
        {name}
      </Text>
      <Text variant="small" color="textSecondary" className="tabular-nums">
        {money(amount)}
      </Text>
    </View>
  );
}

function Unassigned({ data: { unassigned } }: { data: SalaryMonth }) {
  const money = useMoney();
  const navigation = useAppNavigation();
  if (unassigned.used === 0) return null;
  return (
    <Section title="Sin clasificar">
      <Text color="textSecondary">
        {money(unassigned.used)} no cuentan en ninguna parte. Toca cada categoría o cajita para
        elegir la suya.
      </Text>
      <List>
        {unassigned.categories.map(({ id, name, total }) => (
          <ListRow
            key={id}
            title={name}
            trailing={<Text variant="amount">{money(total)}</Text>}
            onPress={() => navigation.navigate('Category', { id })}
          />
        ))}
        {unassigned.pocketed > 0 && (
          <ListRow
            title="Pasado a cajitas"
            trailing={<Text variant="amount">{money(unassigned.pocketed)}</Text>}
            onPress={() => navigation.navigate('SalaryEditor')}
          />
        )}
      </List>
    </Section>
  );
}

const styles = StyleSheet.create({
  parts: { gap: 12 },
  line: { flexDirection: 'row', gap: Spacing.three },
  name: { flex: 1 },
});
