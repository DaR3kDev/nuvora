import { useState } from 'react';

import { type Account, setArchived } from '~/entities/account';
import { Button, Disclosure, Text, toast, usePending } from '~/shared/ui';

/** Hides an account that is no longer used, without losing its movements. */
export function ArchiveAccount({ account: { id, archived } }: { account: Account }) {
  const [open, setOpen] = useState(false);
  const [pending, run] = usePending();

  const change = () =>
    run(async () => {
      await setArchived(id, !archived);
      toast.success(archived ? 'Cuenta activa' : 'Cuenta archivada');
    });

  return (
    <Disclosure
      title={archived ? 'Cuenta archivada' : 'Archivar'}
      detail={archived ? 'No aparece al registrar movimientos' : 'Si ya no usas esta cuenta'}
      open={open}
      onToggle={() => setOpen(!open)}
    >
      <Text color="textSecondary">
        {archived
          ? 'Al reactivarla vuelve a tus listas, con todo su historial.'
          : 'Deja de aparecer en tus listas y conserva sus movimientos. Debe quedar en $ 0 y sin cajitas activas.'}
      </Text>
      <Button
        label={archived ? 'Reactivar' : 'Archivar cuenta'}
        variant="secondary"
        disabled={pending}
        onPress={change}
      />
    </Disclosure>
  );
}
