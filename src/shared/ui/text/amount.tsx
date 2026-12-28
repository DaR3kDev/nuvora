import { useMoney } from '../../lib';
import { usePreferences } from '../../preferences';
import { Appear, useCounted } from '../motion';
import { Text, type TextProps } from './text';

type Props = Pick<TextProps, 'variant' | 'color' | 'style'> & { value: number };

/** The figure a screen is about. When the money changes, it counts up or down to the new one. */
export function Amount({ value, ...props }: Props) {
  const money = useMoney();
  const hidden = usePreferences(({ hideAmounts }) => hideAmounts);
  const shown = useCounted(value);
  return (
    <Appear key={String(hidden)}>
      <Text
        {...props}
        accessibilityLabel={money(value)}
        adjustsFontSizeToFit
        numberOfLines={1}
        className="tabular-nums"
      >
        {money(shown)}
      </Text>
    </Appear>
  );
}
