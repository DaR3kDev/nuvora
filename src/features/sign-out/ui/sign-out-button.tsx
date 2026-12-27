import { useState } from 'react';
import { removeLock } from '~/entities/app-lock';
import { signOut } from '~/entities/session';
import { deleteExport } from '~/shared/export-file';
import { Button, toast } from '~/shared/ui';

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function leave() {
    setPending(true);
    try {
      await signOut();
      deleteExport();
      // Without a session there is nothing to protect, and it lets a forgotten PIN be replaced.
      await removeLock();
    } catch (reason) {
      toast.error((reason as Error).message);
      setPending(false);
    }
  }

  return (
    <Button
      label={pending ? 'Un momento…' : 'Cerrar sesión'}
      variant="secondary"
      disabled={pending}
      onPress={leave}
    />
  );
}
