import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, type ViewProps } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  LayoutAnimationConfig,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

// Every animation of the app, so they all share the same pace. Reanimated runs them outside the
// JavaScript thread, so they stay smooth while data arrives, and skips them when the phone asks for
// reduced motion. What is there when a screen opens does not move: the screen already does.

/** Starts fast and settles gently. A curve, because browsers only understand those. */
const easing = Easing.bezier(0.33, 1, 0.68, 1);
/** Answers to a touch. */
const QUICK = { duration: 120, easing };
/** Something that appears or changes place. */
const ENTER = { duration: 200, easing };
/** A bar that fills. */
const FILL = { duration: 450, easing };

// In a browser an offset of our own leaves the element out of the flow of the page once it ends, over
// what comes next. There it only fades.
const enter = (animation: typeof FadeInDown | typeof FadeInLeft, offset: object) =>
  process.env.EXPO_OS === 'web'
    ? FadeIn.duration(ENTER.duration).easing(easing)
    : animation.duration(ENTER.duration).easing(easing).withInitialValues(offset);

const rise = enter(FadeInDown, { transform: [{ translateY: 8 }] });
const fromRight = enter(FadeInRight, { transform: [{ translateX: 16 }] });
const fromLeft = enter(FadeInLeft, { transform: [{ translateX: -16 }] });
const glide = LinearTransition.duration(ENTER.duration).easing(easing);

/**
 * Fades in while it rises a little, everything inside at once. With another `key`, it does it again.
 */
export function Appear({ children, ...props }: ViewProps) {
  return (
    <Animated.View entering={rise} {...props}>
      <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>
    </Animated.View>
  );
}

/** One of a column that changes: it appears, and moves to its new place when others do. */
export function Glide(props: ViewProps) {
  return <Animated.View entering={rise} layout={glide} {...props} />;
}

type SettlingProps = ViewProps & { pending: boolean };

/** Dims what is about to change. An answer that comes at once never gets to dim it. */
export function Settling({ pending, style, ...props }: SettlingProps) {
  const opacity = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  useEffect(() => {
    opacity.set(pending ? withDelay(150, withTiming(0.4, ENTER)) : withTiming(1, ENTER));
  }, [pending, opacity]);
  return <Animated.View aria-busy={pending} style={[style, animated]} {...props} />;
}

type SlideProps = ViewProps & { value: string };

/** Slides in its children when `value` changes: from the right if it grew, else from the left. */
export function SlideOnChange({ value, ...props }: SlideProps) {
  const [shown, setShown] = useState({ value, grew: true });
  if (shown.value !== value) setShown({ value, grew: value > shown.value });
  return <Animated.View key={value} entering={shown.grew ? fromRight : fromLeft} {...props} />;
}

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

/** Grows from a smaller size each time `active` turns on. */
export function Pop({ active, style, ...props }: ViewProps & { active: boolean }) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const [wasActive, setWasActive] = useState(active);
  useEffect(() => {
    if (active === wasActive) return;
    setWasActive(active);
    if (active) scale.set(withSequence(withTiming(0.8, { duration: 0 }), withTiming(1, ENTER)));
  }, [active, wasActive, scale]);
  return <Animated.View style={[style, animated]} {...props} />;
}

/** Shakes its children sideways each time `times` grows. */
export function Shake({ times, style, ...props }: ViewProps & { times: number }) {
  const offset = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));
  useEffect(() => {
    if (times === 0) return;
    const to = (x: number) => withTiming(x, { duration: 60 });
    offset.set(withSequence(to(-10), to(10), to(-6), to(6), to(0)));
  }, [times, offset]);
  return <Animated.View style={[style, animated]} {...props} />;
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

/** Like `FillTo`, from the bottom of its container up. */
export function RiseTo({ percent, children }: FillProps) {
  const filled = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: `${100 - filled.get()}%` }],
  }));
  useEffect(() => {
    filled.set(withTiming(Math.min(Math.max(percent, 0), 100), FILL));
  }, [filled, percent]);
  return <Animated.View style={[styles.fill, style]}>{children}</Animated.View>;
}

type SegmentProps = { index: number; count: number; children: ReactNode };

/** Carries its child behind the chosen one of `count` options that share a line equally. */
export function SlidingSegment({ index, count, children }: SegmentProps) {
  const position = useSharedValue(index);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: `${position.get() * 100}%` }],
  }));
  useEffect(() => {
    position.set(withTiming(index, ENTER));
  }, [position, index]);
  return (
    <Animated.View style={[styles.segment, { width: `${100 / count}%` }, style]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 }, segment: { height: '100%' } });
