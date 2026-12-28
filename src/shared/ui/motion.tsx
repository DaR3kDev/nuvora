import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, type ViewProps } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  FadeOutUp,
  Keyframe,
  LayoutAnimationConfig,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

// Every animation of the app, so they all share the same pace. Reanimated runs them outside the
// JavaScript thread, so they stay smooth while data arrives, and skips them when the phone asks for
// reduced motion. What is there when a screen opens does not move: the screen already does.

/** Starts fast and settles gently. A curve, because browsers only understand those. */
const easing = Easing.bezier(0.22, 1, 0.36, 1);
/** Answers to a touch. */
const QUICK = { duration: 120, easing };
/** Something that appears or changes place. */
const ENTER = { duration: 280, easing };
/** Something that leaves: nobody waits for it. */
const LEAVE = { duration: 160, easing };
/** A bar that fills. */
const FILL = { duration: 650, easing };

// In a browser an offset of our own leaves the element out of the flow of the page once it ends, over
// what comes next. There it only fades.
const enter = (animation: typeof FadeInDown | typeof FadeInLeft, offset: object) =>
  process.env.EXPO_OS === 'web'
    ? FadeIn.duration(ENTER.duration).easing(easing)
    : animation.duration(ENTER.duration).easing(easing).withInitialValues(offset);

const rise = enter(FadeInDown, { transform: [{ translateY: 8 }] });
const fromRight = enter(FadeInRight, { transform: [{ translateX: 16 }] });
const fromLeft = enter(FadeInLeft, { transform: [{ translateX: -16 }] });
const drop = enter(FadeInDown, { transform: [{ translateY: -24 }] });
const fadeOut = FadeOut.duration(LEAVE.duration).easing(easing);
const liftOut = (process.env.EXPO_OS === 'web' ? FadeOut : FadeOutUp)
  .duration(LEAVE.duration)
  .easing(easing);
const glide = LinearTransition.duration(ENTER.duration).easing(easing);

type AppearProps = ViewProps & Pick<ComponentProps<typeof Animated.View>, 'exiting'>;

/**
 * Fades in while it rises a little, everything inside at once. With another `key`, it does it again.
 */
export function Appear({ children, ...props }: AppearProps) {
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

/** What opens below its title, and fades away when it closes. */
export function Unfold(props: ViewProps) {
  return <Appear exiting={fadeOut} {...props} />;
}

/** For a dialog, which the library that draws it takes in and out. */
export const dialogMotion = {
  backdrop: { entering: FadeIn.duration(ENTER.duration).easing(easing), exiting: fadeOut },
  content: {
    entering: new Keyframe({
      from: { opacity: 0, transform: [{ scale: 0.94 }] },
      to: { opacity: 1, transform: [{ scale: 1 }], easing },
    }).duration(ENTER.duration),
    exiting: fadeOut,
  },
};

type SwipeAwayProps = ViewProps & { onDismiss: () => void };

/** Comes down from the top edge and follows the finger, which can push it back out. */
export function SwipeAway({ onDismiss, children, ...props }: SwipeAwayProps) {
  const offset = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));
  // A tap is left to what is inside.
  const [swipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dy }) => Math.abs(dy) > 6,
      // Downwards there is nowhere to go: it resists.
      onPanResponderMove: (_, { dy }) => offset.set(dy < 0 ? dy : dy / 6),
      onPanResponderRelease: (_, { dy, vy }) => {
        if (dy < -24 || vy < -0.5) onDismiss();
        else offset.set(withTiming(0, ENTER));
      },
      onPanResponderTerminate: () => offset.set(withTiming(0, ENTER)),
    }),
  );
  return (
    <Animated.View entering={drop} exiting={liftOut} {...props}>
      <Animated.View style={style} {...swipe.panHandlers}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

/** Turns its child half way round while `active`. */
export function HalfTurn({ active, children }: { active: boolean; children: ReactNode }) {
  const angle = useSharedValue(active ? 180 : 0);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));
  useEffect(() => {
    angle.set(withTiming(active ? 180 : 0, ENTER));
  }, [active, angle]);
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Goes to a new `value` through the ones in between. */
export function useCounted(value: number) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const last = useRef(value);
  useEffect(() => {
    const start = last.current;
    if (start === value) return;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const time = reduced ? 1 : Math.min(Math.max((now - began) / FILL.duration, 0), 1);
      last.current = Math.round(start + (value - start) * (1 - (1 - time) ** 3));
      setShown(last.current);
      if (time < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return shown;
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

type PopProps = ViewProps & { active: boolean /** The size it starts from. */; from?: number };

/** Grows from a smaller size each time `active` turns on. */
export function Pop({ active, from = 0.8, style, ...props }: PopProps) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const [wasActive, setWasActive] = useState(active);
  useEffect(() => {
    if (active === wasActive) return;
    setWasActive(active);
    if (active) scale.set(withSequence(withTiming(from, { duration: 0 }), withTiming(1, ENTER)));
  }, [active, wasActive, from, scale]);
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
