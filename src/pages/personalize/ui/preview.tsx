import { View } from 'react-native';

import { byBalance, type Pocket, toneAt, usePocketPaint, usePockets } from '~/entities/pocket';
import { Avatar, useCurrentMonth, useSession } from '~/entities/session';
import { useSummary } from '~/entities/summary';
import { homeSectionLabels } from '~/features/personalize';
import { useMoney } from '~/shared/lib';
import { usePreferences } from '~/shared/preferences';
import { Appear, Glide, Logo, Text } from '~/shared/ui';

/** The user's own first screen, smaller, with what is being chosen. */
export function Preview() {
  const { user } = useSession();
  const { data } = useSummary(useCurrentMonth());
  const { data: pockets = [] } = usePockets();
  const money = useMoney();
  const title = usePreferences(({ homeTitle }) => homeTitle.trim()) || 'Nuvora';
  const hidden = usePreferences(({ hiddenSections }) => hiddenSections);
  const order = usePreferences(({ sectionOrder }) => sectionOrder);
  if (!user || !data) return null;
  const available = data.balance - data.reserved;
  const text = money(available);
  return (
    <View
      accessible
      accessibilityLabel={`Así se ve Inicio: ${title}`}
      className="gap-3 rounded-3xl border border-border bg-background p-4"
    >
      <View className="flex-row items-center gap-2">
        <Logo size={24} />
        <Text variant="strong" numberOfLines={1} className="flex-1">
          {title}
        </Text>
        <Avatar name={user.name} image={user.image} size={28} />
      </View>
      <View>
        <Text variant="small" color="textSecondary">
          Libre para gastar
        </Text>
        <Appear key={text}>
          <Text variant="title" adjustsFontSizeToFit numberOfLines={1} className="tabular-nums">
            {text}
          </Text>
        </Appear>
      </View>
      <View className="h-5 flex-row gap-1">
        <View
          className="rounded-md bg-primary"
          style={{ flexBasis: 0, flexGrow: Math.max(available, 1) }}
        />
        {byBalance(pockets).map(
          (pocket, index) =>
            pocket.balance > 0 && <Block key={pocket.id} pocket={pocket} tone={toneAt(index)} />,
        )}
      </View>
      <View className="gap-1.5">
        {order
          .filter((section) => !hidden.includes(section))
          .map((section) => (
            <Glide key={section}>
              <View className="h-8 justify-center rounded-lg bg-popover px-3">
                <Text variant="small" color="textSecondary" numberOfLines={1}>
                  {homeSectionLabels[section]}
                </Text>
              </View>
            </Glide>
          ))}
      </View>
    </View>
  );
}

function Block({ pocket: { id, balance }, tone }: { pocket: Pocket; tone: number }) {
  const { paint } = usePocketPaint(id, tone);
  return (
    <View
      className="rounded-md"
      style={[{ minWidth: 6, flexBasis: 0, flexGrow: balance }, paint]}
    />
  );
}
