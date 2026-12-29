import { type ReactNode, useEffect, useRef, useState } from 'react';
import { StyleSheet, type ViewProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ENTER, FILL, QUICK } from './timing';

// What is already there and answers to a touch or to a new value.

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

export type FillProps = { percent: number; children: ReactNode };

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

type SlideToProps = ViewProps & {
  /** How far down it goes. Without a place it fades away, and later appears in the new one. */
  y: number | undefined;
};

/** Carries what is inside from one row to another. */
export function SlideTo({ y, style, ...props }: SlideToProps) {
  const offset = useSharedValue(y ?? 0);
  const opacity = useSharedValue(y === undefined ? 0 : 1);
  const seen = useRef(y !== undefined);
  const animated = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: offset.get() }],
  }));
  useEffect(() => {
    if (y !== undefined) offset.set(seen.current ? withTiming(y, ENTER) : y);
    opacity.set(withTiming(y === undefined ? 0 : 1, QUICK));
    seen.current = y !== undefined;
  }, [y, offset, opacity]);
  return <Animated.View style={[style, animated]} {...props} />;
}

/** Fades in while it rises a little each time `active` turns on. */
export function Revealed({ active, style, ...props }: ViewProps & { active: boolean }) {
  const shown = useSharedValue(1);
  const was = useRef(active);
  const animated = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * 8 }],
  }));
  useEffect(() => {
    if (active && !was.current) {
      shown.set(withSequence(withTiming(0, { duration: 0 }), withTiming(1, ENTER)));
    }
    was.current = active;
  }, [active, shown]);
  return <Animated.View style={[style, animated]} {...props} />;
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

const styles = StyleSheet.create({
  fill: { flex: 1 },
  segment: { height: '100%' },
});
