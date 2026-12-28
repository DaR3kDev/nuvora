import IconArrowDown from '@tabler/icons-react-native/IconArrowDown';
import IconChartPie from '@tabler/icons-react-native/IconChartPie';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import IconCreditCard from '@tabler/icons-react-native/IconCreditCard';
import IconEye from '@tabler/icons-react-native/IconEye';
import IconPencil from '@tabler/icons-react-native/IconPencil';
import IconPig from '@tabler/icons-react-native/IconPig';
import IconReceipt from '@tabler/icons-react-native/IconReceipt';
import IconRepeat from '@tabler/icons-react-native/IconRepeat';
import { Pressable, View } from 'react-native';

import { formatMoney } from '~/shared/lib';
import type { ScreenProps } from '~/shared/navigation';
import { Card, FormScreen, Icon, type IconComponent, RowIcon, Section, Text } from '~/shared/ui';

// Round numbers, to do the sum in one's head.
const TOTAL = 1_000_000;
const SET_ASIDE = 300_000;

/** The idea behind the app, with an example, and what each part is for. */
export function HelpPage({ navigation }: ScreenProps<'Help'>) {
  return (
    <FormScreen>
      <Section title="Cuánto puedes gastar">
        <Text color="textSecondary">
          Tu banco te muestra todo lo que tienes. Nuvora te muestra lo que queda después de apartar
          para tus metas.
        </Text>
        <Example />
      </Section>
      <Section title="Las partes de Nuvora">
        <View className="overflow-hidden rounded-2xl bg-popover py-1">
          <Part
            icon={IconCreditCard}
            title="Cuentas"
            detail="Los lugares donde está tu dinero: efectivo, banco, ahorros o tarjeta"
            onPress={() => navigation.navigate('Tabs', { screen: 'Accounts' })}
          />
          <Part
            icon={IconReceipt}
            title="Movimientos"
            detail="Lo que entra y lo que sale. Cada uno cambia el saldo de su cuenta"
            onPress={() => navigation.navigate('Tabs', { screen: 'Transactions' })}
          />
          <Part
            icon={IconPig}
            title="Cajitas"
            detail="Dinero apartado para algo. Sigue en tu cuenta, pero ya no cuenta como libre"
            onPress={() => navigation.navigate('Tabs', { screen: 'Pockets' })}
          />
          <Part
            icon={IconChartPie}
            title="Reparto del salario"
            detail="Divide lo que ganas en partes y mira cómo va cada una"
            onPress={() => navigation.navigate('Salary')}
          />
          <Part
            icon={IconRepeat}
            title="Movimientos que se repiten"
            detail="El arriendo o el salario: los creas una vez y Nuvora los anota en su fecha"
            onPress={() => navigation.navigate('RecurringList')}
          />
        </View>
      </Section>
      <Section title="Bueno saberlo">
        <Card>
          <View className="gap-4">
            <Tip icon={IconPencil} text="Toca un movimiento para corregirlo o eliminarlo" />
            <Tip icon={IconEye} text="El ojo de Inicio oculta los valores si hay gente cerca" />
            <Tip icon={IconArrowDown} text="En el teléfono, desliza hacia abajo para actualizar" />
          </View>
        </Card>
      </Section>
      <Text variant="small" color="textSecondary">
        Nuvora no se conecta con tu banco ni mueve tu dinero: solo lleva las cuentas que tú
        escribes.
      </Text>
    </FormScreen>
  );
}

function Example() {
  return (
    <Card>
      <View className="gap-3">
        <Text variant="small" color="textSecondary">
          Un ejemplo
        </Text>
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          className="h-8 flex-row gap-1"
        >
          <View className="rounded-md bg-primary" style={{ flex: TOTAL - SET_ASIDE }} />
          <View className="rounded-md bg-primary" style={{ flex: SET_ASIDE, opacity: 0.42 }} />
        </View>
        <Line label="En tu banco" amount={TOTAL} />
        <Line label="En la cajita del viaje" amount={-SET_ASIDE} />
        <View className="border-t border-border pt-3">
          <Line label="Libre para gastar" amount={TOTAL - SET_ASIDE} strong />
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

type PartProps = { icon: IconComponent; title: string; detail: string; onPress: () => void };

/** Like a row of a list, with room for the whole explanation. */
function Part({ icon, title, detail, onPress }: PartProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3 active:bg-secondary"
    >
      <RowIcon>
        <Icon icon={icon} size={22} color="textSecondary" />
      </RowIcon>
      <View className="flex-1">
        <Text>{title}</Text>
        <Text variant="small" color="textSecondary">
          {detail}
        </Text>
      </View>
      <Icon icon={IconChevronRight} size={18} color="textSecondary" />
    </Pressable>
  );
}

function Tip({ icon, text }: { icon: IconComponent; text: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <Icon icon={icon} size={22} color="textSecondary" />
      <Text className="flex-1">{text}</Text>
    </View>
  );
}
