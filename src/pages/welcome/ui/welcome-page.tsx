import { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '~/entities/session';
import type { ScreenProps } from '~/shared/navigation';
import { setPreferences } from '~/shared/preferences';
import { MaxContentWidth } from '~/shared/theme';
import { Button, Logo, Text } from '~/shared/ui';

import { parts } from './parts';
import { Section } from './section';
import { Steps } from './steps';

const last = parts.length - 1;

/** What the app is for, one thing at a time. Before the first sign-in, and later from the help. */
export function WelcomePage({ navigation }: ScreenProps<'Welcome'>) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const signedIn = Boolean(useSession().user);
  const scroll = useRef<ScrollViewInstance>(null);
  const [current, setCurrent] = useState(0);
  // The furthest one: going back does not empty what was already filled.
  const [reached, setReached] = useState(0);

  const goTo = (index: number) =>
    scroll.current?.scrollTo({ x: index * width, animated: !reduced });

  const leave = (view: 'known' | 'new') => {
    setPreferences({ welcomeSeen: true });
    if (signedIn) navigation.goBack();
    else navigation.replace('SignIn', { view });
  };

  // The button of Android goes back one section before leaving.
  useEffect(() => {
    if (current === 0) return;
    const { remove } = BackHandler.addEventListener('hardwareBackPress', () => {
      scroll.current?.scrollTo({ x: (current - 1) * width, animated: !reduced });
      return true;
    });
    return remove;
  }, [current, width, reduced]);

  // Turning the phone changes how wide each section is.
  const place = useRef(0);
  useEffect(() => {
    scroll.current?.scrollTo({ x: place.current * width, animated: false });
  }, [width]);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={({ nativeEvent: { contentOffset, layoutMeasurement } }) => {
          // While the phone turns, the offset still belongs to the previous width.
          if (Math.abs(layoutMeasurement.width - width) > 1) return;
          const index = Math.min(Math.max(Math.round(contentOffset.x / width), 0), last);
          place.current = index;
          setCurrent(index);
          setReached((furthest) => Math.max(furthest, index));
        }}
        className="flex-1"
      >
        {parts.map((part, index) => (
          <Section
            key={part.title}
            part={part}
            width={width}
            active={index === current}
            shown={index <= reached}
          />
        ))}
      </ScrollView>
      <View
        className="absolute h-10 flex-row items-center gap-2 self-center rounded-full bg-background px-4"
        style={{ top: insets.top + 20, pointerEvents: 'none' }}
      >
        <Logo size={18} />
        <Text variant="strong">Nuvora</Text>
      </View>
      <View
        className="w-full gap-3 self-center px-5 pt-2"
        style={{ maxWidth: MaxContentWidth, paddingBottom: Math.max(insets.bottom, 16) }}
      >
        {current < last ? (
          <View className="flex-row items-center gap-2">
            <View className="flex-1 items-start">
              <Pressable
                accessibilityRole="button"
                onPress={() => (current > 0 ? goTo(current - 1) : leave('known'))}
                className="min-h-12 justify-center rounded-xl px-3 hover:bg-secondary active:bg-secondary"
              >
                <Text color="textSecondary">{current > 0 ? 'Atrás' : 'Omitir'}</Text>
              </Pressable>
            </View>
            <Steps current={current} />
            <View className="min-w-28 flex-1 items-end">
              <Button label="Siguiente" onPress={() => goTo(current + 1)} />
            </View>
          </View>
        ) : (
          <>
            <Steps current={current} />
            {signedIn ? (
              <Button label="Listo" onPress={() => leave('known')} />
            ) : (
              <>
                <Button label="Crear mi cuenta" onPress={() => leave('new')} />
                <Button
                  label="Ya tengo cuenta"
                  variant="secondary"
                  onPress={() => leave('known')}
                />
              </>
            )}
          </>
        )}
      </View>
    </View>
  );
}
