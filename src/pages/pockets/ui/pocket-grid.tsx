import { useWindowDimensions, View } from 'react-native';

import { type Pocket, PocketBox, pocketStatusLabels, toneOf, useGoalText } from '~/entities/pocket';
import { useMoney } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { Arrive, Press, Text } from '~/shared/ui';

/** From this width on there is room for three in a row. */
const WIDE = 560;

export function PocketGrid({ pockets }: { pockets: Pocket[] }) {
  const { width } = useWindowDimensions();
  // The same one under all of them says nothing.
  const sameAccount = new Set(pockets.map(({ accountName }) => accountName)).size === 1;
  return (
    <View className="-mx-2 flex-row flex-wrap gap-y-8">
      {pockets.map((pocket, index) => (
        <Arrive
          key={pocket.id}
          index={index}
          className="px-2"
          style={{ width: width < WIDE ? '50%' : '33.33%' }}
        >
          <PocketTile
            pocket={pocket}
            tone={toneOf(pocket.id, pockets)}
            showsAccount={!sameAccount}
          />
        </Arrive>
      ))}
    </View>
  );
}

type TileProps = { pocket: Pocket; tone: number; showsAccount: boolean };

function PocketTile({ pocket, tone, showsAccount }: TileProps) {
  const money = useMoney();
  const navigation = useAppNavigation();
  const { id, name, accountName, status, balance, goalAmount } = pocket;
  const goal = useGoalText(pocket);
  const notes = [
    ...(showsAccount ? [accountName] : []),
    ...(status === 'active' ? [] : [pocketStatusLabels[status]]),
  ];
  return (
    <Press onPress={() => navigation.navigate('Pocket', { id })} className="gap-3">
      <PocketBox id={id} balance={balance} goalAmount={goalAmount} tone={tone} height={124} />
      <View>
        <Text numberOfLines={1}>{name}</Text>
        <Text variant="amount" numberOfLines={1} adjustsFontSizeToFit>
          {money(balance)}
        </Text>
        <Text variant="small" color="textSecondary">
          {goal ?? 'Sin meta'}
        </Text>
        {notes.length > 0 && (
          <Text variant="small" color="textSecondary" numberOfLines={1}>
            {notes.join(', ')}
          </Text>
        )}
      </View>
    </Press>
  );
}
