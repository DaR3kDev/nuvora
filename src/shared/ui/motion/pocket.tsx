import { useEffect, useRef } from 'react';
import { StyleSheet, type ViewProps } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { FillProps } from './reactions';
import { ENTER, easing, FILL } from './timing';

// Money going into a pocket: the lid opens, it falls, the level rises and, at the goal, a flag.

/** The lid of a box hangs a little open, and opens wide to let something in. */
const AJAR = -5;
const WIDE = -34;
/** The screen where the money was moved is still leaving. */
const AFTER_CLOSING = 350;
const FALL = { duration: 420, easing: Easing.in(Easing.quad) };
/** What fell in is at the bottom. */
const LANDED = AFTER_CLOSING + ENTER.duration + FALL.duration;

type RiseProps = FillProps & {
  /** How many things fell in: the level waits for the last one. */ drops?: number;
};

/** Like `FillTo`, from the bottom of its container up. */
export function RiseTo({ percent, drops = 0, children }: RiseProps) {
  const seen = useRef(drops);
  const filled = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: `${100 - filled.get()}%` }],
  }));
  useEffect(() => {
    const wait = drops === seen.current ? 0 : LANDED;
    seen.current = drops;
    filled.set(withDelay(wait, withTiming(Math.min(Math.max(percent, 0), 100), FILL)));
  }, [filled, percent, drops]);
  return <Animated.View style={[styles.fill, style]}>{children}</Animated.View>;
}

type LidProps = ViewProps & { closed: boolean /** How many things went in. */; drops: number };

export function Lid({ closed, drops, style, ...props }: LidProps) {
  const rest = closed ? 0 : AJAR;
  const angle = useSharedValue(rest);
  const animated = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));
  const seen = useRef(drops);
  useEffect(() => {
    const opens = drops !== seen.current;
    seen.current = drops;
    angle.set(
      opens
        ? withDelay(
            AFTER_CLOSING,
            withSequence(
              withTiming(WIDE, ENTER),
              withDelay(FALL.duration, withTiming(rest, ENTER)),
            ),
          )
        : withTiming(rest, ENTER),
    );
  }, [angle, drops, rest]);
  return <Animated.View style={[styles.lid, style, animated]} {...props} />;
}

/** Falls into a box each time `drops` grows. The rest of the time it is not there. */
export function Falling({ drops, style, ...props }: ViewProps & { drops: number }) {
  const fall = useSharedValue(0);
  const animated = useAnimatedStyle(() => {
    const done = fall.get();
    return {
      opacity: done > 0 && done < 1 ? 1 : 0,
      transform: [{ translateY: done * 76 - 28 }],
    };
  });
  useEffect(() => {
    if (drops === 0) return;
    fall.set(0);
    fall.set(withDelay(AFTER_CLOSING + ENTER.duration, withTiming(1, FALL)));
  }, [drops, fall]);
  return <Animated.View style={[style, animated]} {...props} />;
}

type RaisedProps = ViewProps & { /** It has just been achieved. */ fresh: boolean };

/** Rises from its foot and waves a few times. If it was already there, it stays still. */
export function Raised({ fresh, style, ...props }: RaisedProps) {
  const size = useSharedValue(fresh ? 0 : 1);
  const angle = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: size.get() }, { rotate: `${angle.get()}deg` }],
  }));
  useEffect(() => {
    if (!fresh) return;
    const start = LANDED + ENTER.duration;
    const to = (degrees: number) => withTiming(degrees, { duration: 180, easing });
    size.set(withDelay(start, withTiming(1, ENTER)));
    angle.set(withDelay(start + ENTER.duration, withSequence(to(8), to(-6), to(5), to(-3), to(0))));
  }, [fresh, size, angle]);
  return <Animated.View style={[styles.raised, style, animated]} {...props} />;
}

const landed = FadeIn.duration(ENTER.duration)
  .easing(easing)
  .delay(LANDED + ENTER.duration);

/** Appears once what fell in is at the bottom, or at once if nothing did. */
export function Landed({ fresh, ...props }: RaisedProps) {
  return <Animated.View entering={fresh ? landed : undefined} {...props} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  lid: { transformOrigin: 'left bottom' },
  raised: { transformOrigin: 'left bottom' },
});
