import IconArrowDown from '@tabler/icons-react-native/IconArrowDown';
import IconChartPie from '@tabler/icons-react-native/IconChartPie';
import IconCreditCard from '@tabler/icons-react-native/IconCreditCard';
import IconEye from '@tabler/icons-react-native/IconEye';
import IconHeartHandshake from '@tabler/icons-react-native/IconHeartHandshake';
import IconPencil from '@tabler/icons-react-native/IconPencil';
import IconPig from '@tabler/icons-react-native/IconPig';
import IconReceipt from '@tabler/icons-react-native/IconReceipt';
import IconRepeat from '@tabler/icons-react-native/IconRepeat';
import IconTarget from '@tabler/icons-react-native/IconTarget';
import { View } from 'react-native';

import { formatMoney } from '~/shared/lib';
import type { ScreenProps } from '~/shared/navigation';
import { Button, Card, FormScreen, Section, Text } from '~/shared/ui';
import { FreeSum, story } from '~/widgets/example-story';

import { Part, Step, Tip } from './pieces';
import { questions } from './questions';

/** The idea behind the app, told as the month of someone, and what each part is for. */
export function HelpPage({ navigation }: ScreenProps<'Help'>) {
  return (
    <FormScreen>
      <Section title="Un cuaderno para tus cuentas">
        <Text>
          Anotas lo que tienes, lo que gastas y lo que guardas. Nuvora hace las sumas y te dice
          cuánto puedes gastar.
        </Text>
        <Text>No se conecta con tu banco, no pide sus claves y no mueve tu dinero.</Text>
      </Section>
      <Section title={`Así la usa ${story.name}`}>
        <Card>
          <View className="gap-4">
            <Step
              number={1}
              text={`Tiene ${formatMoney(story.start)} en el banco. Crea una cuenta llamada Banco y escribe ese valor.`}
            />
            <Step
              number={2}
              text={`Hace mercado por ${formatMoney(story.groceries)}. Toca +, escribe el valor, elige Mercado y guarda.`}
            />
            <Step
              number={3}
              text={`Quiere visitar a su hermana. Crea una cajita llamada Viaje y le pone ${formatMoney(story.setAside)}.`}
            />
          </View>
        </Card>
        <Text>Al abrir Nuvora, el número grande es lo que le queda libre:</Text>
        <FreeSum />
      </Section>
      <Section title="Las partes de Nuvora">
        <View className="overflow-hidden rounded-2xl bg-popover py-1">
          <Part
            icon={IconCreditCard}
            title="Cuentas"
            detail="Los lugares donde está tu dinero"
            example="Billetera, Banco, Alcancía"
            onPress={() => navigation.navigate('Tabs', { screen: 'Accounts' })}
          />
          <Part
            icon={IconReceipt}
            title="Movimientos"
            detail="Cada vez que gastas o recibes dinero"
            example="Gasté $ 8.000 en el bus"
            onPress={() => navigation.navigate('Tabs', { screen: 'Transactions' })}
          />
          <Part
            icon={IconPig}
            title="Cajitas"
            detail="Dinero guardado para algo, como en un sobre. No sale de tu cuenta"
            example="Una cajita para los regalos de Navidad"
            onPress={() => navigation.navigate('Tabs', { screen: 'Pockets' })}
          />
          <Part
            icon={IconChartPie}
            title="Reparto del salario"
            detail="Divide lo que ganas y mira cómo va cada parte"
            example="La mitad para la casa y un poco para ahorrar"
            onPress={() => navigation.navigate('Salary')}
          />
          <Part
            icon={IconTarget}
            title="Presupuestos"
            detail="Lo máximo que quieres gastar en algo al mes. Te avisa, pero no te bloquea"
            example="Hasta $ 200.000 en mercado"
            onPress={() => navigation.navigate('Budgets')}
          />
          <Part
            icon={IconHeartHandshake}
            title="Deudas y préstamos"
            detail="Lo que debes y lo que te deben, con cada pago"
            example="Le presté $ 50.000 a mi sobrino"
            onPress={() => navigation.navigate('Debts')}
          />
          <Part
            icon={IconRepeat}
            title="Movimientos que se repiten"
            detail="Lo que pagas o recibes cada mes. Lo escribes una vez y Nuvora lo anota en su fecha"
            example="El arriendo, el 5 de cada mes"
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
      <Section title="Preguntas comunes">
        <Card>
          <View className="gap-5">
            {questions.map(({ question, answer }) => (
              <View key={question} className="gap-1">
                <Text variant="strong">{question}</Text>
                <Text color="textSecondary">{answer}</Text>
              </View>
            ))}
          </View>
        </Card>
      </Section>
      <Button
        label="Ver la bienvenida"
        variant="secondary"
        onPress={() => navigation.navigate('Welcome')}
      />
    </FormScreen>
  );
}
