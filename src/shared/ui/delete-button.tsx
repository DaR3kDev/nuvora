import { useRef, useState } from 'react';

import { Button } from './button';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogContent,
  AlertDialogFooter,
} from './gluestack/alert-dialog';
import { Text } from './text';

type Props = {
  label?: string;
  /** What is lost. */
  detail?: string;
  disabled?: boolean;
  onDelete: () => void;
};

/** Asks before deleting. */
export function DeleteButton({
  label = 'Eliminar',
  detail = 'No podrás recuperarlo después.',
  disabled,
  onDelete,
}: Props) {
  const [confirming, setConfirming] = useState(false);
  // The dialog can still be tapped while it closes: one question deletes once.
  const asking = useRef(false);
  const open = () => {
    asking.current = true;
    setConfirming(true);
  };
  const close = () => {
    asking.current = false;
    setConfirming(false);
  };
  return (
    <>
      <Button label={label} variant="danger" disabled={disabled} onPress={open} />
      <AlertDialog isOpen={confirming} onClose={close}>
        <AlertDialogBackdrop />
        <AlertDialogContent aria-label="Confirmar eliminación">
          <Text variant="heading" accessibilityRole="header">
            ¿Eliminar?
          </Text>
          <Text color="textSecondary">{detail}</Text>
          <AlertDialogFooter>
            <Button label="Cancelar" variant="secondary" onPress={close} />
            <Button
              label="Sí, eliminar"
              variant="danger"
              onPress={() => {
                if (!asking.current) return;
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
