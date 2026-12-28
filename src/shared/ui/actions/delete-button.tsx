import IconTrash from '@tabler/icons-react-native/IconTrash';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Icon } from '../art/icon';
import { AlertDialog, AlertDialogBackdrop, AlertDialogContent } from '../gluestack/alert-dialog';
import { Text } from '../text/text';
import { Button } from './button';

type Props = {
  label?: string;
  /** The question, with the name of what would be deleted. */
  title: string;
  /** What is lost, and what is not. */
  detail?: string;
  disabled?: boolean;
  /** On a screen that is only for this. Otherwise it stays quiet, below what people came for. */
  main?: boolean;
  onDelete: () => void;
};

/** Asks before deleting. */
export function DeleteButton({
  label = 'Eliminar',
  title,
  detail = 'Esto no se puede deshacer',
  disabled,
  main,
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
      <Button
        label={label}
        variant={main ? 'danger' : 'quiet'}
        disabled={disabled}
        onPress={open}
      />
      <AlertDialog isOpen={confirming} onClose={close}>
        <AlertDialogBackdrop />
        <AlertDialogContent aria-label={title}>
          <View className="size-12 items-center justify-center self-center rounded-full bg-secondary">
            <Icon icon={IconTrash} size={24} color="expense" />
          </View>
          <View className="gap-1">
            <Text variant="heading" accessibilityRole="header" className="text-center">
              {title}
            </Text>
            <Text color="textSecondary" className="text-center">
              {detail}
            </Text>
          </View>
          <View className="gap-2 pt-2">
            <Button
              label="Sí, eliminar"
              variant="danger"
              onPress={() => {
                if (!asking.current) return;
                close();
                onDelete();
              }}
            />
            <Button label="Cancelar" variant="secondary" onPress={close} />
          </View>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
