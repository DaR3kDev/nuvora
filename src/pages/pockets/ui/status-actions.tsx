import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { deletePocket, type Pocket, type PocketStatus, setPocketStatus } from '~/entities/pocket';
import { Spacing } from '~/shared/theme';
import { Button, DeleteButton, Disclosure, Glide, Text, toast, usePending } from '~/shared/ui';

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

const titles: Record<PocketStatus, string> = {
  active: 'Activa. Puedes pausarla, completarla o archivarla',
  paused: 'En pausa. Puedes reanudarla o archivarla',
  completed: 'Completada. Puedes reactivarla o archivarla',
  archived: 'Archivada. Puedes reactivarla',
};

const hints: Record<PocketStatus, string> = {
  active: 'En pausa no recibe aportes automáticos. Para archivarla debe quedar en $ 0.',
  paused: 'No recibe aportes automáticos hasta que la reanudes.',
  completed: 'Ya no recibe dinero. Puedes retirarlo o trasladarlo.',
  archived: 'Conserva su historial y no recibe dinero.',
};

const changed: Record<PocketStatus, string> = {
  active: 'Cajita activa',
  paused: 'Cajita en pausa',
  completed: 'Cajita completada',
  archived: 'Cajita archivada',
};

type Props = { pocket: Pocket; hasHistory: boolean; onDeleted: () => void };

export function StatusActions({ pocket, hasHistory, onDeleted }: Props) {
  const [pending, run] = usePending();
  const [open, setOpen] = useState(false);

  const change = (status: PocketStatus) =>
    run(async () => {
      await setPocketStatus(pocket.id, status);
      toast.success(changed[status]);
    });

  const remove = () =>
    run(async () => {
      await deletePocket(pocket.id);
      onDeleted();
      toast.success('Cajita eliminada');
    });

  return (
    <Disclosure
      title="Estado"
      detail={titles[pocket.status]}
      open={open}
      onToggle={() => setOpen(!open)}
    >
      <Text color="textSecondary">
        {hints[pocket.status]}
        {hasHistory && ' Como ya tiene movimientos, no se puede eliminar.'}
      </Text>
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
        {!hasHistory && (
          <DeleteButton
            title={`¿Eliminar «${pocket.name}»?`}
            disabled={pending}
            onDelete={remove}
          />
        )}
      </Glide>
    </Disclosure>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
