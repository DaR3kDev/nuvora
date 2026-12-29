import { ScrollView } from 'react-native';

import { useMoney } from '~/shared/lib';
import { Field, Press, Text } from '~/shared/ui';

import type { Frequent } from '../model/frequent';

type Props = { frequent: Frequent[]; onChoose: (one: Frequent) => void };

/** What is always paid, to write it down with one touch and save. */
export function FrequentChoices({ frequent, onChoose }: Props) {
  const money = useMoney();
  return (
    <Field label="Lo de siempre">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 8 }}
      >
        {frequent.map((one) => {
          const name = one.note || one.categoryName;
          return (
            <Press
              key={JSON.stringify(one)}
              accessibilityLabel={`Llenar con ${name}, ${money(one.amount)}`}
              onPress={() => onChoose(one)}
              className="min-h-12 justify-center rounded-xl bg-popover px-4 py-2"
            >
              <Text numberOfLines={1} style={{ maxWidth: 180 }}>
                {name}
              </Text>
              <Text variant="small" color="textSecondary" className="tabular-nums">
                {money(one.amount)}
              </Text>
            </Press>
          );
        })}
      </ScrollView>
    </Field>
  );
}
