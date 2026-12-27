import { useNavigationState, useRoute } from '@react-navigation/native';
import { type ReactNode, useEffect, useLayoutEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

// Reanimated runs these outside the JavaScript thread, so they stay smooth while data arrives, and
// skips them when the phone asks for reduced motion.

const easing = Easing.out(Easing.cubic);
const QUICK = { duration: 120, easing };
const ENTER = { duration: 180, easing };
const FILL = { duration: 450, easing };

/** Shrinks a little what the finger is pressing. Give `handlers` to the `Pressable`. */
export function usePressScale() {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const handlers = {
    onPressIn: () => scale.set(withTiming(0.96, QUICK)),
    onPressOut: () => scale.set(withTiming(1, QUICK)),
  };
  return { style, handlers };
}

/** Fades in a tab each time it is chosen, but not when a screen on top of it closes. */
export function FadeInTab({ children }: { children: ReactNode }) {
  const { key } = useRoute();
  const isChosen = useNavigationState(({ routes, index }) => routes[index].key === key);
  const opacity = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  // A layout effect, because it is also undone when a hidden tab stops drawing.
  useLayoutEffect(() => {
    if (!isChosen) return;
    opacity.set(withTiming(1, ENTER));
    return () => opacity.set(0);
  }, [isChosen, opacity]);
  return <Animated.View style={[styles.fill, style]}>{children}</Animated.View>;
}

type FillProps = { percent: number; children: ReactNode };

/** Slides its child, as wide as the track, until it covers `percent` of it. */
export function FillTo({ percent, children }: FillProps) {
  const filled = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: `${filled.get() - 100}%` }],
  }));
  useEffect(() => {
    filled.set(withTiming(Math.min(Math.max(percent, 0), 100), FILL));
  }, [filled, percent]);
  return <Animated.View style={[styles.fill, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
