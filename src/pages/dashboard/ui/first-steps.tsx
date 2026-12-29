import IconCheck from '@tabler/icons-react-native/IconCheck';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useAccounts } from '~/entities/account';
import { useHistory } from '~/entities/history';
import { usePockets } from '~/entities/pocket';
import { useCurrentMonth } from '~/entities/session';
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
  const history = useHistory(useCurrentMonth());
  const loaded = accounts.data && pockets.data && history.data;

  const steps = [
    {
      title: 'Crea tu primera cuenta',
      detail:
        'Es un lugar donde tienes dinero. Por ejemplo, Billetera, y escribes cuánto hay en ella',
      action: 'Crear cuenta',
      done: Boolean(accounts.data?.length),
      open: () => navigation.navigate('Account', { id: 'new' }),
    },
    {
      title: 'Anota tu primer gasto',
      detail: 'Por ejemplo, lo que pagaste hoy de almuerzo. Después lo haces con el botón +',
      action: 'Anotar un gasto',
      done: Boolean(history.data?.months.some(({ income, expense }) => income > 0 || expense > 0)),
      open: () => navigation.navigate('Transaction', { id: 'new' }),
    },
    {
      title: 'Guarda dinero en una cajita',
      detail: 'Es como un sobre con nombre. Por ejemplo, Navidad. El dinero no sale de tu cuenta',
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
          className="min-h-12 items-center justify-center rounded-xl hover:bg-secondary active:bg-secondary"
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
