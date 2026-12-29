import { useEffect } from 'react';
import type { ViewProps } from 'react-native';
import Animated, {
  type EasingFunction,
  type EasingFunctionFactory,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { easing } from './timing';

// What gives life to the landscapes. They are the only ones that go on without end, and just while
// their drawing is on screen.

type Arrival = {
  delay?: number;
  duration?: number;
  easing?: EasingFunction | EasingFunctionFactory;
};

/** From 0 to 1 when `active` turns on. Goes back once nobody sees it. */
export function useArrival(
  active: boolean,
  { delay = 0, duration = 900, easing: curve = easing }: Arrival = {},
) {
  const done = useSharedValue(0);
  useEffect(() => {
    done.set(
      active
        ? withDelay(delay, withTiming(1, { duration, easing: curve }))
        : withDelay(500, withTiming(0, { duration: 0 })),
    );
  }, [active, delay, duration, curve, done]);
  return done;
}

/** The seconds that have gone by while `active`. Stopped for who asks for less motion. */
export function useClock(active: boolean) {
  const reduced = useReducedMotion();
  const seconds = useSharedValue(0);
  const { setActive } = useFrameCallback(({ timeSincePreviousFrame }) => {
    // After a pause everything goes on from where it was.
    seconds.set(seconds.get() + Math.min(timeSincePreviousFrame ?? 0, 50) / 1000);
  }, false);
  useEffect(() => {
    setActive(active && !reduced);
    return () => setActive(false);
  }, [active, reduced, setActive]);
  return seconds;
}

type EnterProps = ViewProps & { active: boolean /** Where it comes from. */; y: number } & Arrival;

/** Appears in its place. */
export function Enter({ active, y, delay, duration, style, ...props }: EnterProps) {
  const done = useArrival(active, { delay, duration });
  const animated = useAnimatedStyle(() => ({
    opacity: done.get(),
    transform: [{ translateY: (1 - done.get()) * y }],
  }));
  return <Animated.View style={[style, animated]} {...props} />;
}
