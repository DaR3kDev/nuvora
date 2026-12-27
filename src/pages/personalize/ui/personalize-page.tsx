import { View } from 'react-native';

import { Avatar, useSession } from '~/entities/session';
import { useSummary } from '~/entities/summary';
import {
  AccentSetting,
  AmountsSetting,
  HomeSectionsSetting,
  ModeSetting,
} from '~/features/personalize';
import { currentMonth, useMoney } from '~/shared/lib';
import { Appear, FormScreen, ProgressBar, Section, Text } from '~/shared/ui';

export function PersonalizePage() {
  return (
    <FormScreen>
      <Preview />
      <Section title="Tema">
        <ModeSetting />
      </Section>
      <Section title="Color">
        <AccentSetting />
      </Section>
      <Section title="Privacidad">
        <AmountsSetting />
      </Section>
      <Section title="Qué ver en Inicio">
        <HomeSectionsSetting />
      </Section>
      <Text variant="small" color="textSecondary">
        Estos cambios se guardan solo en este dispositivo.
      </Text>
    </FormScreen>
  );
}

/** The user's own balance, with the colors and the privacy being chosen. */
function Preview() {
  const { user } = useSession();
  const { data } = useSummary(currentMonth());
  const money = useMoney();
  if (!user || !data) return null;
  const available = data.balance - data.reserved;
  const free = data.balance > 0 ? Math.max(0, (available / data.balance) * 100) : 0;
  const text = money(available);
  return (
    <View className="gap-4 rounded-2xl bg-popover p-5">
      <View className="flex-row items-center gap-4">
        <Avatar name={user.name} image={user.image} size={44} />
        <View className="flex-1">
          <Text variant="small" color="textSecondary">
            Libre para gastar
          </Text>
          <Appear key={text}>
            <Text variant="title" adjustsFontSizeToFit numberOfLines={1} className="tabular-nums">
              {text}
            </Text>
          </Appear>
        </View>
      </View>
      <ProgressBar percent={free} label="Libre del total de tus cuentas" />
    </View>
  );
}
