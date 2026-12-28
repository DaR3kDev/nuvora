import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { type Pocket, PocketBox, toneOf, usePockets } from '~/entities/pocket';
import { PocketLookSetting } from '~/features/personalize';
import { useAppNavigation } from '~/shared/navigation';
import { Appear, EmptyState, LoadStatus, Section, Text, usePressScale } from '~/shared/ui';

/** Every pocket together, to give each one its look without leaving. */
export function PocketsPanel() {
  const navigation = useAppNavigation();
  const { data, error, refetch } = usePockets();
  const [chosenId, setChosenId] = useState<string | null>(null);
  if (!data) return <LoadStatus error={error?.message} onRetry={refetch} />;
  const pockets = data.filter(({ status }) => status !== 'archived');
  const chosen = pockets.find(({ id }) => id === chosenId) ?? pockets[0];
  if (!chosen) {
    return (
      <EmptyState
        title="Todavía no tienes cajitas"
        detail="Cuando crees una, aquí le pones su color y su icono."
        action={{
          label: 'Crear cajita',
          onPress: () => navigation.navigate('PocketEditor', { id: 'new' }),
        }}
      />
    );
  }
  return (
    <>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Cajita"
        className="-mx-1 flex-row flex-wrap gap-y-2"
      >
        {pockets.map((pocket) => (
          <PocketOption
            key={pocket.id}
            pocket={pocket}
            tone={toneOf(pocket.id, pockets)}
            selected={pocket.id === chosen.id}
            onPress={() => setChosenId(pocket.id)}
          />
        ))}
      </View>
      <Appear key={chosen.id}>
        <Section title={chosen.name}>
          <PocketLookSetting pocketId={chosen.id} />
        </Section>
      </Appear>
    </>
  );
}

type OptionProps = { pocket: Pocket; tone: number; selected: boolean; onPress: () => void };

function PocketOption({ pocket, tone, selected, onPress }: OptionProps) {
  const { style, handlers } = usePressScale();
  const { id, name, balance, goalAmount } = pocket;
  return (
    <Animated.View style={[{ width: '33.33%', paddingHorizontal: 4 }, style]}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={name}
        accessibilityState={{ checked: selected }}
        aria-checked={selected}
        onPress={onPress}
        {...handlers}
        className={`gap-2 rounded-2xl border bg-popover px-3 pt-1 pb-3 ${selected ? 'border-foreground' : 'border-popover'}`}
      >
        <PocketBox id={id} balance={balance} goalAmount={goalAmount} tone={tone} height={88} />
        <Text variant="small" numberOfLines={1} className="text-center">
          {name}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
