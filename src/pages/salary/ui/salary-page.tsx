import { router, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  PartProgress,
  type PartStatus,
  type SalaryMonth,
  useSalaryMonth,
} from '~/entities/salary-plan';
import { useMonthStore } from '~/features/select-month';
import { formatMoney } from '~/shared/lib';
import { Spacing } from '~/shared/theme';
import {
  Button,
  Card,
  EmptyState,
  FormScreen,
  List,
  ListRow,
  LoadStatus,
  MonthPicker,
  StaleNotice,
  Text,
} from '~/shared/ui';

const edit = () => router.push('/salary/edit');

export function SalaryPage() {
  const { month, setMonth } = useMonthStore();
  const salary = useSalaryMonth(month);
  const { data, error, refetch } = salary;

  function content() {
    if (!data) return <LoadStatus error={error?.message} onRetry={refetch} />;
    if (!data.plan) {
      return (
        <>
          <EmptyState
            title="Reparte tu salario"
            detail="Pon las partes que quieras, como gastos personales, una moto o dinero disponible. Nuvora te dirá cómo va cada una."
          />
          <Button label="Elegir el reparto" onPress={edit} />
        </>
      );
    }
    return (
      <>
        <Card>
          <MonthPicker month={month} onChange={setMonth} />
          <Text color="textSecondary">
            {data.total > 0
              ? `Repartes ${formatMoney(data.total)}${data.plan.salary === null ? ' de ingresos del mes' : ' de salario'}.`
              : 'Aún no hay ingresos este mes. Registra tu salario o escríbelo en el reparto para saber cuánto aportar a cada parte.'}
          </Text>
        </Card>
        {data.parts.map((part) => (
          <PartCard key={part.id} part={part} />
        ))}
        <Unassigned data={data} />
        <Button label="Cambiar el reparto" variant="secondary" onPress={edit} />
      </>
    );
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: 'Reparto del salario' }} />
      <StaleNotice queries={[salary]} />
      {content()}
    </FormScreen>
  );
}

function PartCard({ part }: { part: PartStatus }) {
  return (
    <Card>
      <PartProgress part={part} />
      {part.pocketed > 0 && <Line name="Pasado a cajitas" amount={part.pocketed} />}
      {part.categories.map(({ id, name, total }) => (
        <Line key={id} name={name} amount={total} />
      ))}
    </Card>
  );
}

function Line({ name, amount }: { name: string; amount: number }) {
  return (
    <View style={styles.line}>
      <Text numberOfLines={1} style={styles.name}>
        {name}
      </Text>
      <Text variant="amount">{formatMoney(amount)}</Text>
    </View>
  );
}

function Unassigned({ data: { unassigned } }: { data: SalaryMonth }) {
  if (unassigned.used === 0) return null;
  return (
    <View style={styles.section}>
      <Text variant="heading" accessibilityRole="header">
        Sin clasificar
      </Text>
      <Text color="textSecondary">
        {formatMoney(unassigned.used)} no cuentan en ninguna parte. Toca cada categoría o cajita
        para elegir la suya.
      </Text>
      <List>
        {unassigned.categories.map(({ id, name, total }) => (
          <ListRow
            key={id}
            title={name}
            trailing={<Text variant="amount">{formatMoney(total)}</Text>}
            onPress={() => router.push({ pathname: '/category/[id]', params: { id } })}
          />
        ))}
        {unassigned.pocketed > 0 && (
          <ListRow
            title="Pasado a cajitas"
            trailing={<Text variant="amount">{formatMoney(unassigned.pocketed)}</Text>}
            onPress={edit}
          />
        )}
      </List>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: Spacing.three },
  name: { flex: 1 },
  section: { gap: Spacing.two },
});
