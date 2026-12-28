import { Appear } from './motion';
import { Text } from './text';

type Props = { label: string; amount: string };

/** The sum of what a screen lists, above it. */
export function Total({ label, amount }: Props) {
  return (
    <Appear key={amount}>
      <Text color="textSecondary">{label}</Text>
      <Text variant="display" adjustsFontSizeToFit numberOfLines={1}>
        {amount}
      </Text>
    </Appear>
  );
}
