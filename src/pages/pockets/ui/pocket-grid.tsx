import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { type Pocket, PocketBox, pocketStatusLabels, toneOf, useGoalText } from '~/entities/pocket';
import { useMoney } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { Text, usePressScale } from '~/shared/ui';

/** From this width on there is room for three in a row. */
const WIDE = 560;

export function PocketGrid({ pockets }: { pockets: Pocket[] }) {
  const { width } = useWindowDimensions();
  return (
    <View className="-mx-2 flex-row flex-wrap gap-y-8">
      {pockets.map((pocket) => (
        <View key={pocket.id} className="px-2" style={{ width: width < WIDE ? '50%' : '33.33%' }}>
          <PocketTile pocket={pocket} tone={toneOf(pocket.id, pockets)} />
        </View>
      ))}
    </View>
  );
}

function PocketTile({ pocket, tone }: { pocket: Pocket; tone: number }) {
  const money = useMoney();
  const navigation = useAppNavigation();
  const { style, handlers } = usePressScale();
  const { id, name, accountName, status, balance, goalAmount } = pocket;
  const goal = useGoalText(pocket);
  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('Pocket', { id })}
        {...handlers}
        className="gap-3"
      >
        <PocketBox id={id} balance={balance} goalAmount={goalAmount} tone={tone} height={124} />
        <View>
          <Text numberOfLines={1}>{name}</Text>
          <Text variant="amount" numberOfLines={1} adjustsFontSizeToFit>
            {money(balance)}
          </Text>
          <Text variant="small" color="textSecondary" numberOfLines={1}>
            {goal ?? 'Sin meta'}
          </Text>
          <Text variant="small" color="textSecondary" numberOfLines={1}>
            {status === 'active' ? accountName : `${accountName}, ${pocketStatusLabels[status]}`}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
