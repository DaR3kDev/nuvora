import { Progress, ProgressFilledTrack } from '../gluestack/progress';
import { FillTo } from '../motion';

type Props = {
  /** From 0 to 100. */
  percent: number;
  label: string;
  /** `neutral` when another bar next to it is the one that matters, `over` past its limit. */
  tone?: 'accent' | 'neutral' | 'over';
};

export function ProgressBar({ percent, label, tone }: Props) {
  return (
    <Progress
      value={percent}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
    >
      <FillTo percent={percent}>
        <ProgressFilledTrack tone={tone} />
      </FillTo>
    </Progress>
  );
}
