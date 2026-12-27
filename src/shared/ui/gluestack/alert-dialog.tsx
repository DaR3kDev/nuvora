import { createAlertDialog } from '@gluestack-ui/core/alert-dialog/creator';
import { tva, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import type { ComponentProps } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

const UIAlertDialog = createAlertDialog({
  Root: withStyleContext(View, 'ALERT_DIALOG'),
  Body: ScrollView,
  Content: Animated.createAnimatedComponent(View),
  CloseButton: Pressable,
  Header: View,
  Footer: View,
  Backdrop: Animated.createAnimatedComponent(Pressable),
});

const rootStyle = tva({ base: 'h-full w-full items-center justify-center p-6' });
const backdropStyle = tva({ base: 'absolute inset-0 bg-black/60' });
const contentStyle = tva({
  base: 'w-full max-w-sm gap-4 rounded-2xl bg-popover p-6',
});
const footerStyle = tva({ base: 'flex-row flex-wrap justify-end gap-2' });

type AlertDialogProps = ComponentProps<typeof UIAlertDialog> & { className?: string };

/**
 * Drawn by `GluestackProvider`, which the lock screen covers. Only iOS uses the system's modal: its
 * modal screens would hide the dialog, and there the lock screen has a window of its own.
 */
export function AlertDialog({ className, ...props }: AlertDialogProps) {
  return (
    <UIAlertDialog
      {...props}
      useRNModal={Platform.OS === 'ios'}
      className={rootStyle({ class: className })}
      context={{}}
      pointerEvents="box-none"
    />
  );
}

export function AlertDialogBackdrop(props: ComponentProps<typeof UIAlertDialog.Backdrop>) {
  return (
    <UIAlertDialog.Backdrop
      entering={FadeIn.duration(160)}
      {...props}
      className={backdropStyle({})}
    />
  );
}

export function AlertDialogContent(props: ComponentProps<typeof UIAlertDialog.Content>) {
  return (
    <UIAlertDialog.Content
      pointerEvents="auto"
      entering={FadeIn.duration(160)}
      {...props}
      className={contentStyle({})}
    />
  );
}

export function AlertDialogFooter(props: ComponentProps<typeof UIAlertDialog.Footer>) {
  return <UIAlertDialog.Footer {...props} className={footerStyle({})} />;
}
