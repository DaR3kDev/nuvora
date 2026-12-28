import { View } from 'react-native';
import { Amount } from './amount';
import { Text } from './text';

type Props = { label: string; amount: number };

/** The sum of what a screen lists, above it. */
export function Total({ label, amount }: Props) {
  return (
    <View>
      <Text color="textSecondary">{label}</Text>
      <Amount variant="display" value={amount} />
    </View>
  );
}
