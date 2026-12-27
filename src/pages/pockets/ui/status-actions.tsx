import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { type Pocket, type PocketStatus, setPocketStatus } from '~/entities/pocket';
import { Spacing } from '~/shared/theme';
import { Button, FormError, Text } from '~/shared/ui';

const actions: Record<PocketStatus, { status: PocketStatus; label: string }[]> = {
  active: [
    { status: 'paused', label: 'Pausar' },
    { status: 'completed', label: 'Marcar completada' },
    { status: 'archived', label: 'Archivar' },
  ],
  paused: [
    { status: 'active', label: 'Reanudar' },
    { status: 'archived', label: 'Archivar' },
  ],
  completed: [
    { status: 'active', label: 'Reactivar' },
    { status: 'archived', label: 'Archivar' },
  ],
  archived: [{ status: 'active', label: 'Reactivar' }],
};

const hints: Record<PocketStatus, string> = {
  active: 'En pausa no recibe aportes automáticos. Para archivarla debe quedar en $ 0.',
  paused: 'No recibe aportes automáticos hasta que la reanudes.',
  completed: 'Ya no recibe dinero. Puedes retirarlo o trasladarlo.',
  archived: 'Conserva su historial y no recibe dinero.',
};

export function StatusActions({ pocket }: { pocket: Pocket }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(status: PocketStatus) {
    setPending(true);
    setError(null);
    try {
      await setPocketStatus(pocket.id, status);
    } catch (reason) {
      setError((reason as Error).message);
    }
    setPending(false);
  }

  return (
    <View style={styles.section}>
      <Text variant="heading" accessibilityRole="header">
        Estado
      </Text>
      <Text color="textSecondary">{hints[pocket.status]}</Text>
      {error && <FormError message={error} />}
      <View style={styles.actions}>
        {actions[pocket.status].map(({ status, label }) => (
          <Button
            key={status}
            label={label}
            variant="secondary"
            disabled={pending}
            onPress={() => change(status)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
