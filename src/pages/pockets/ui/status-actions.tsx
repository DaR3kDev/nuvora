import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { deletePocket, type Pocket, type PocketStatus, setPocketStatus } from '~/entities/pocket';
import { Spacing } from '~/shared/theme';
import { Button, DeleteButton, FormError, Glide, Section, Text } from '~/shared/ui';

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

type Props = { pocket: Pocket; hasHistory: boolean; onDeleted: () => void };

export function StatusActions({ pocket, hasHistory, onDeleted }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (reason) {
      setError((reason as Error).message);
    }
    setPending(false);
  }

  const change = (status: PocketStatus) => run(() => setPocketStatus(pocket.id, status));
  const remove = () =>
    run(async () => {
      await deletePocket(pocket.id);
      onDeleted();
    });

  return (
    <Section title="Estado">
      <Text color="textSecondary">
        {hints[pocket.status]}
        {hasHistory && ' Como ya tiene movimientos, no se puede eliminar.'}
      </Text>
      {error && <FormError message={error} />}
      <Glide style={styles.actions}>
        {actions[pocket.status].map(({ status, label }) => (
          <Button
            key={status}
            label={label}
            variant="secondary"
            disabled={pending}
            onPress={() => change(status)}
          />
        ))}
        {!hasHistory && <DeleteButton disabled={pending} onDelete={remove} />}
      </Glide>
    </Section>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
