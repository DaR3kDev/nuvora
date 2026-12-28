import IconCheck from '@tabler/icons-react-native/IconCheck';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';

import { useAccounts } from '~/entities/account';
import { useHistory } from '~/entities/history';
import { usePockets } from '~/entities/pocket';
import { useToday } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { setPreferences } from '~/shared/preferences';
import { Appear, Button, Card, Icon, Section, Text } from '~/shared/ui';

/**
 * What to do first, one thing at a time. It leaves by itself once everything is done, or before if
 * the person hides it.
 */
export function FirstSteps() {
  const navigation = useAppNavigation();
  const accounts = useAccounts();
  const pockets = usePockets();
  const history = useHistory(useToday().slice(0, 7));
  const loaded = accounts.data && pockets.data && history.data;

  const steps = [
    {
      title: 'Crea tu primera cuenta',
      detail: 'Un lugar donde guardas dinero: tu billetera, tu banco o tus ahorros',
      action: 'Crear cuenta',
      done: Boolean(accounts.data?.length),
      open: () => navigation.navigate('Account', { id: 'new' }),
    },
    {
      title: 'Registra un movimiento',
      detail: 'Algo que gastaste o que te entró. También con el botón + de abajo',
      action: 'Registrar movimiento',
      done: Boolean(history.data?.months.some(({ income, expense }) => income > 0 || expense > 0)),
      open: () => navigation.navigate('Transaction', { id: 'new' }),
    },
    {
      title: 'Aparta dinero en una cajita',
      detail: 'Para un viaje, una deuda o una emergencia. El dinero sigue en tu cuenta',
      action: 'Crear cajita',
      done: Boolean(pockets.data?.length),
      open: () => navigation.navigate('PocketEditor', { id: 'new' }),
    },
  ];
  const next = steps.findIndex(({ done }) => !done);
  const finished = Boolean(loaded) && next === -1;
  useEffect(() => {
    if (finished) setPreferences({ guideHidden: true });
  }, [finished]);
  if (!loaded || finished) return null;

  return (
    <Appear>
      <Section
        title="Primeros pasos"
        action={
          next > 0
            ? { label: 'Ocultar', onPress: () => setPreferences({ guideHidden: true }) }
            : undefined
        }
      >
        <Card>
          <View className="gap-5">
            {steps.map(({ title, detail, action, done, open }, index) => (
              <View key={title} className="flex-row gap-3">
                <StepMark number={index + 1} done={done} current={index === next} />
                <View className="flex-1 gap-3">
                  <View>
                    <Text
                      variant={index === next ? 'strong' : 'body'}
                      color={index === next ? 'text' : 'textSecondary'}
                    >
                      {title}
                    </Text>
                    {index === next && (
                      <Text variant="small" color="textSecondary">
                        {detail}
                      </Text>
                    )}
                  </View>
                  {index === next && <Button label={action} onPress={open} />}
                </View>
              </View>
            ))}
          </View>
        </Card>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('Help')}
          className="min-h-12 items-center justify-center rounded-xl active:bg-secondary"
        >
          <Text color="textSecondary">Cómo funciona Nuvora</Text>
        </Pressable>
      </Section>
    </Appear>
  );
}

type MarkProps = { number: number; done: boolean; current: boolean };

function StepMark({ number, done, current }: MarkProps) {
  return (
    <View
      accessible
      accessibilityLabel={done ? `Paso ${number}, hecho` : `Paso ${number}`}
      className={`size-7 items-center justify-center rounded-full ${done ? 'bg-primary' : current ? 'bg-foreground' : 'bg-secondary'}`}
    >
      {done ? (
        <Icon icon={IconCheck} size={16} color="onAccent" />
      ) : (
        <Text variant="small" color={current ? 'onInk' : 'textSecondary'}>
          {number}
        </Text>
      )}
    </View>
  );
}
