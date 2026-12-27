import { useState } from 'react';

import { Button } from './button';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogContent,
  AlertDialogFooter,
} from './gluestack/alert-dialog';
import { Text } from './text';

type Props = { disabled?: boolean; onDelete: () => void };

/** Asks before deleting. */
export function DeleteButton({ disabled, onDelete }: Props) {
  const [confirming, setConfirming] = useState(false);
  const close = () => setConfirming(false);
  return (
    <>
      <Button
        label="Eliminar"
        variant="danger"
        disabled={disabled}
        onPress={() => setConfirming(true)}
      />
      <AlertDialog isOpen={confirming} onClose={close}>
        <AlertDialogBackdrop />
        <AlertDialogContent aria-label="Confirmar eliminación">
          <Text variant="heading" accessibilityRole="header">
            ¿Eliminar?
          </Text>
          <Text color="textSecondary">No podrás recuperarlo después.</Text>
          <AlertDialogFooter>
            <Button label="Cancelar" variant="secondary" onPress={close} />
            <Button
              label="Sí, eliminar"
              variant="danger"
              onPress={() => {
                close();
                onDelete();
              }}
            />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
