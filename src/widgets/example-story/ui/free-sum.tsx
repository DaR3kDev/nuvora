import { View } from 'react-native';

import { formatMoney } from '~/shared/lib';
import { Card, Text } from '~/shared/ui';

import { story } from '../model/story';

/** The subtraction behind "Libre para gastar", written as on paper. */
export function FreeSum() {
  return (
    <Card>
      <View className="gap-2">
        <Line label="Tenía" amount={story.start} />
        <Line label="Gastó en mercado" amount={-story.groceries} />
        <Line label="Guardó para el viaje" amount={-story.setAside} />
        <View className="border-t border-border pt-2">
          <Line label="Libre para gastar" amount={story.free} strong />
        </View>
      </View>
    </Card>
  );
}

function Line({ label, amount, strong }: { label: string; amount: number; strong?: boolean }) {
  return (
    <View className="flex-row items-center gap-3">
      <Text variant={strong ? 'strong' : 'body'} className="flex-1">
        {label}
      </Text>
      <Text variant="amount">{formatMoney(amount)}</Text>
    </View>
  );
}
