import { type ComponentProps, useState } from 'react';
import { PanResponder, View, type ViewProps } from 'react-native';
import Animated, {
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
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { ENTER, easing, LEAVE } from './timing';

// What appears, moves to a new place or leaves.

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
/** Each row a little after the one above. The last ones come together, so nobody waits. */
const arrivals = Array.from({ length: 7 }, (_, index) =>
  enter(FadeInDown, { transform: [{ translateY: 8 }] }).delay(index * 40),
);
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

/** Phones move a screen in by themselves. In a browser it would change all at once. */
export const ScreenIn = process.env.EXPO_OS === 'web' ? Appear : View;

/** One of a column that changes: it appears, and moves to its new place when others do. */
export function Glide(props: ViewProps) {
  return <Animated.View entering={rise} layout={glide} {...props} />;
}

type ArriveProps = ViewProps & { /** Its place among the others. */ index: number };

/** One of several that come in one after another, also when the screen opens. */
export function Arrive({ index, ...props }: ArriveProps) {
  return (
    <LayoutAnimationConfig skipEntering={false}>
      <Animated.View
        entering={arrivals[Math.min(index, arrivals.length - 1)]}
        layout={glide}
        {...props}
      />
    </LayoutAnimationConfig>
  );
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

type SlideProps = ViewProps & { value: string };

/** Slides in its children when `value` changes: from the right if it grew, else from the left. */
export function SlideOnChange({ value, ...props }: SlideProps) {
  const [shown, setShown] = useState({ value, grew: true });
  if (shown.value !== value) setShown({ value, grew: value > shown.value });
  return <Animated.View key={value} entering={shown.grew ? fromRight : fromLeft} {...props} />;
}
