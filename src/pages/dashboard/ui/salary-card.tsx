import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { PartProgress, useSalaryMonth } from '~/entities/salary-plan';
import { Button, Card, List, ListRow, Text } from '~/shared/ui';

const SHOWN = 4;

/** Left out while it loads or fails: the rest of the dashboard does not depend on it. */
export function SalaryCard({ month }: { month: string }) {
  const { data } = useSalaryMonth(month);
  if (!data) return null;
  const open = () => router.push('/salary');
  if (!data.plan) {
    return (
      <List>
        <ListRow
          title="Reparte tu salario"
          detail="Gastos, moto, ahorro: tú eliges las partes"
          onPress={() => router.push('/salary/edit')}
        />
      </List>
    );
  }
  return (
    <View style={styles.section}>
      <Text variant="heading" accessibilityRole="header">
        Reparto del salario
      </Text>
      <Card>
        {data.total === 0 && (
          <Text color="textSecondary">
            Escribe tu salario o registra un ingreso para saber cuánto aportar a cada parte.
          </Text>
        )}
        {data.total > 0 &&
          data.parts.slice(0, SHOWN).map((part) => <PartProgress key={part.id} part={part} />)}
        <Button
          label={
            data.parts.length > SHOWN ? `Ver las ${data.parts.length} partes` : 'Ver el reparto'
          }
          variant="secondary"
          onPress={open}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: 12 } });
