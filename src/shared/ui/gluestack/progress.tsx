import { createProgress } from '@gluestack-ui/core/progress/creator';
import { tva, type VariantProps, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

const UIProgress = createProgress({
  Root: withStyleContext(View, 'PROGRESS'),
  FilledTrack: View,
});

const progressStyle = tva({ base: 'h-1.5 w-full overflow-hidden rounded-full bg-secondary' });
const filledTrackStyle = tva({
  base: 'h-full w-full rounded-full',
  variants: {
    tone: {
      accent: 'bg-primary',
      neutral: 'bg-muted-foreground opacity-45',
      over: 'bg-destructive',
    },
  },
});

type ProgressProps = ComponentProps<typeof UIProgress> & { className?: string };

export function Progress({ className, ...props }: ProgressProps) {
  return <UIProgress {...props} className={progressStyle({ class: className })} context={{}} />;
}

type FilledTrackProps = VariantProps<typeof filledTrackStyle>;

/** As wide as the track. `FillTo` slides it: the one of gluestack-ui sets a width by itself. */
export function ProgressFilledTrack({ tone = 'accent' }: FilledTrackProps) {
  return <View className={filledTrackStyle({ tone })} />;
}
