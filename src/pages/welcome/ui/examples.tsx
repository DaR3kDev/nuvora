import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CategorySymbol } from '~/entities/category';
import { formatMoney } from '~/shared/lib';
import { Card, ProgressBar, RowIcon, Text } from '~/shared/ui';
import { story } from '~/widgets/example-story';

// The month of the example, drawn with the app's own pieces. Each section goes on from the one before.
// `shown` tells that the section was reached: only then its bar fills.

export type ExampleProps = { shown: boolean };

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="flex-row items-center gap-3">
      <Text className="flex-1">{label}</Text>
      {children}
    </View>
  );
}

export function StartExample() {
  return (
    <Card>
      <Line label={`${story.name} tiene en su banco`}>
        <Text variant="amount">{formatMoney(story.start)}</Text>
      </Line>
    </Card>
  );
}

export function MovementExample() {
  return (
    <Card>
      <View className="gap-3">
        <View className="flex-row items-center gap-3">
          <RowIcon>
            <CategorySymbol icon="cart" />
          </RowIcon>
          <Text className="flex-1">Mercado</Text>
          <Text variant="amount">{formatMoney(-story.groceries)}</Text>
        </View>
        <Line label="Le quedan">
          <Text variant="amount">{formatMoney(story.left)}</Text>
        </Line>
      </View>
    </Card>
  );
}

export function PocketExample({ shown }: ExampleProps) {
  return (
    <Card>
      <View className="gap-2">
        <Line label="Cajita del viaje">
          <Text variant="amount">{formatMoney(story.setAside)}</Text>
        </Line>
        <ProgressBar
          percent={shown ? (story.setAside / story.goal) * 100 : 0}
          label="Cajita del viaje"
        />
        <Text color="textSecondary">El pasaje cuesta {formatMoney(story.goal)}</Text>
      </View>
    </Card>
  );
}

export function LimitExample({ shown }: ExampleProps) {
  return (
    <Card>
      <View className="gap-2">
        <Line label="Para mercado este mes">
          <Text variant="amount">{formatMoney(story.limit)}</Text>
        </Line>
        <ProgressBar percent={shown ? (story.groceries / story.limit) * 100 : 0} label="Mercado" />
        <Text color="textSecondary">Le quedan {formatMoney(story.limit - story.groceries)}</Text>
      </View>
    </Card>
  );
}
