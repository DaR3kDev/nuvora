import type { ReactNode } from 'react';
import { type SharedValue, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import { Circle } from 'react-native-svg';

import { useArrival } from '../../motion';
import { Cloud, Stars } from './nature';
import type { PlaceProps } from './place';
import { AnimatedPath, Piece, useStage } from './stage';

type LightProps = PlaceProps & {
  /** How far it reaches from its center. */
  reach: number;
  children: ReactNode;
};

/** The sun or the moon: rises to its place. */
export function Rising({ reach, children, ...place }: LightProps) {
  const { active, scale } = useStage();
  const done = useArrival(active, { duration: 2600 });
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - done.get()) * 80 * scale }],
  }));
  return (
    <Piece {...place} box={[-reach, -reach, reach, reach]} style={style}>
      {children}
    </Piece>
  );
}

/** Goes with the wind, the big ones faster, and comes back in by the other side. */
export function DriftingCloud({ color, ...place }: PlaceProps & { color: string }) {
  const { clock, scale, from, to } = useStage();
  const { x, size = 1 } = place;
  const style = useAnimatedStyle(() => {
    const start = from - 60 * size;
    const span = to + 90 * size - start;
    const at = (x - start + clock.get() * (4 + 7 * size)) % span;
    return {
      transform: [
        { translateX: (start + at - x) * scale },
        { translateY: Math.sin(clock.get() * 0.5 + x) * 1.5 * scale },
      ],
    };
  });
  return (
    <Piece {...place} box={[-88, -50, 60, 14]} style={style}>
      <Cloud x={0} y={0} color={color} />
    </Piece>
  );
}

// Where each one flies in the flock, its size and how fast it beats its wings.
const flock = [
  { dx: 24, dy: 0, size: 1, pace: 13 },
  { dx: -10, dy: 13, size: 0.82, pace: 14.5 },
  { dx: 50, dy: 16, size: 0.74, pace: 15.5 },
] as const;

type BirdProps = { bird: (typeof flock)[number]; clock: SharedValue<number>; color: string };

/** Beats its wings a few times, and then glides with them open. */
function Bird({ bird: { dx, dy, size, pace }, clock, color }: BirdProps) {
  const animatedProps = useAnimatedProps(() => {
    const t = clock.get();
    const beating = Math.min(Math.max(Math.sin(t * 1.15 + dx) * 3 + 1.4, 0), 1);
    const turn = t * pace + dx;
    // The tip follows the rest of the wing a little later.
    const wing = 0.7 + (Math.sin(turn) - 0.7) * beating;
    const tip = 0.35 + (Math.sin(turn - 0.9) - 0.35) * beating;
    // Each beat lifts the body.
    const x = dx + Math.sin(t * 0.8 + dy) * 3;
    const y = dy + Math.sin(t * 0.6 + dx) * 3 - Math.cos(turn) * 1.6 * beating;
    const reach = (12.5 - Math.abs(tip) * 2.5) * size;
    const wingY = y - (2.5 + 7 * wing) * size;
    const tipY = y + (1 - 8.5 * tip) * size;
    return {
      d: `M${x - reach} ${tipY} Q${x - 6 * size} ${wingY} ${x} ${y} Q${x + 6 * size} ${wingY} ${x + reach} ${tipY}`,
    };
  });
  return (
    <AnimatedPath
      animatedProps={animatedProps}
      stroke={color}
      strokeWidth={2.6 * size}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}

/** Crosses the sky from side to side, and after a while it comes by again. */
export function Flock({ color, y }: { color: string; y: number }) {
  const { clock, scale, from, to } = useStage();
  const style = useAnimatedStyle(() => {
    const span = to - from + 120;
    // A third of the time there are none. The first ones do not take long.
    const at = (clock.get() * 34 + 20) % (span * 1.5);
    return {
      opacity: at < span ? 1 : 0,
      transform: [
        { translateX: (from - 80 + at) * scale },
        { translateY: (Math.sin(at / 60) * 7 - (at / span) * 22) * scale },
        { rotate: `${Math.cos(at / 60) * 3 - 3}deg` },
      ],
    };
  });
  return (
    <Piece x={0} y={y} box={[-36, -26, 76, 42]} style={style}>
      {flock.map((bird) => (
        <Bird key={bird.dx} bird={bird} clock={clock} color={color} />
      ))}
    </Piece>
  );
}

function StarGroup({ half, pace }: { half: 0 | 1; pace: number }) {
  const { clock } = useStage();
  const style = useAnimatedStyle(() => {
    const t = clock.get() * pace;
    return { opacity: 0.68 + Math.sin(t) * 0.2 + Math.sin(t * 2.7) * 0.12 };
  });
  return (
    <Piece x={0} y={0} box={[30, 26, 380, 204]} style={style}>
      <Stars half={half} />
    </Piece>
  );
}

/** They do not all shine at once. */
export function TwinklingStars() {
  return (
    <>
      <StarGroup half={0} pace={1.3} />
      <StarGroup half={1} pace={2.1} />
    </>
  );
}

/** The light of a flame: never twice the same. */
export function Flicker({ reach, ...place }: PlaceProps & { reach: number }) {
  const { clock } = useStage();
  const style = useAnimatedStyle(() => {
    const t = clock.get();
    const flame = Math.sin(t * 3.1) * 0.5 + Math.sin(t * 7.3) * 0.3 + Math.sin(t * 13.7) * 0.2;
    return { opacity: 0.78 + flame * 0.22, transform: [{ scale: 1 + flame * 0.05 }] };
  });
  return (
    <Piece {...place} box={[-reach, -reach, reach, reach]} style={style}>
      <Circle r={reach * 0.94} fill="#FBC765" opacity={0.08} />
      <Circle r={reach * 0.72} fill="#FBC765" opacity={0.1} />
      <Circle r={reach * 0.48} fill="#FBC765" opacity={0.16} />
    </Piece>
  );
}
