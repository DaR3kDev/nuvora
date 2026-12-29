import type { ReactNode } from 'react';
import { Easing, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import { Ellipse, Path, Rect } from 'react-native-svg';

import { useArrival } from '../../motion';
import { Pine } from './nature';
import type { PlaceProps } from './place';
import { AnimatedPath, Piece, useStage } from './stage';

// Out of the component: with another one in each render, the lid would fall again.
const FALL = Easing.out(Easing.bounce);

/** The wind moves it, now more and now less. */
export function SwayingPine({ lit, shade, ...place }: PlaceProps & { lit: string; shade: string }) {
  const { clock } = useStage();
  const { x } = place;
  const style = useAnimatedStyle(() => {
    // The wind gets to each one at its own time.
    const t = clock.get() - x / 90;
    const gust = 0.9 + Math.sin(t * 0.45) * 0.7;
    return {
      transform: [{ rotate: `${(Math.sin(t * 1.3) + Math.sin(t * 2.9) * 0.35) * gust}deg` }],
    };
  });
  return (
    <Piece {...place} box={[-32, -88, 32, 3]} style={style}>
      <Pine x={0} y={0} lit={lit} shade={shade} />
    </Piece>
  );
}

type PlantedProps = PlaceProps & {
  box: readonly [number, number, number, number];
  delay: number;
  children: ReactNode;
};

/** Is stuck in the ground, and shakes until it is still. */
export function Planted({ delay, box, children, ...place }: PlantedProps) {
  const { active, scale } = useStage();
  const done = useArrival(active, { delay, duration: 1100, easing: Easing.linear });
  const style = useAnimatedStyle(() => {
    const at = done.get();
    const falling = Math.max(1 - at * 5, 0);
    const shaking = at < 0.2 ? 0 : Math.exp((0.2 - at) * 6) * (1 - at);
    return {
      opacity: Math.min(at * 8, 1),
      transform: [
        { translateY: -falling * falling * 26 * scale },
        { rotate: `${Math.sin((at - 0.2) * 26) * shaking * 9}deg` },
      ],
    };
  });
  return (
    <Piece {...place} box={box} style={style}>
      {children}
    </Piece>
  );
}

type CrateProps = PlaceProps & {
  /** How much of it is full, from 0 to 1. */
  full: number;
  color: string;
  delay: number;
};

/** A pocket as the app draws them: an open box that fills up, and closes once it is full. */
export function FillingCrate({ full, color, delay, ...place }: CrateProps) {
  const { active } = useStage();
  const closes = full === 1;
  const filled = useArrival(active, { delay, duration: 1500 });
  const shut = useArrival(active, {
    delay: delay + 1100,
    duration: 700,
    easing: FALL,
  });
  const inside = useAnimatedProps(() => {
    const top = -2 - 58 * full * filled.get();
    // What goes in still moves a little until it is all there.
    const wave = Math.sin(filled.get() * 16) * 5 * (1 - filled.get()) * full;
    return {
      d: `M-30 ${top + wave} Q-15 ${top - wave} 0 ${top} T30 ${top - wave} V-2 H-30 Z`,
    };
  });
  const lid = useAnimatedProps(() => {
    const open = 14 + 34 * Math.sin(Math.min(filled.get() * 1.05, 1) * Math.PI);
    const angle = ((closes ? 48 * (1 - shut.get()) : open) * -Math.PI) / 180;
    // It turns around its left corner.
    const at = (x: number, y: number) =>
      `${-38 + x * Math.cos(angle) - y * Math.sin(angle)} ${-62 + x * Math.sin(angle) + y * Math.cos(angle)}`;
    return { d: `M${at(5, -5)} L${at(71, -5)}` };
  });
  const check = useAnimatedProps(() => {
    const at = Math.max(shut.get() * 2 - 1, 0);
    const down = Math.min(at * 3, 1);
    const up = Math.max(at * 1.5 - 0.5, 0);
    return {
      d: `M-10 -32 L${-10 + 7 * down} ${-32 + 7 * down} L${-10 + 7 * down + 14 * up} ${-32 + 7 * down - 15 * up}`,
      strokeOpacity: at > 0 ? 1 : 0,
    };
  });
  return (
    <Piece {...place} box={[-46, -142, 46, 8]}>
      <Ellipse cx={0} cy={1} rx={42} ry={5} fill="#1D1740" opacity={0.3} />
      <Rect x={-34} y={-62} width={68} height={62} rx={9} fill="#F6F0FF" />
      <AnimatedPath animatedProps={inside} fill={color} />
      <AnimatedPath
        animatedProps={lid}
        stroke={closes ? color : '#DCD1F5'}
        strokeWidth={10}
        strokeLinecap="round"
      />
      {closes && (
        <AnimatedPath
          animatedProps={check}
          stroke="#FFFFFF"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </Piece>
  );
}

/** The cloth from one point to another. The wave grows as it gets away from the pole. */
function clothFrom(start: number, turn: number) {
  'worklet';
  const edge = (x: number, y: number, late: number) =>
    `${x} ${y + Math.sin(turn - x * 0.12 - late) * (0.6 + x * 0.085)}`;
  let d = 'M';
  for (let step = 0; step <= 8; step++) {
    d += `${step ? ' L' : ''}${edge(start + ((60 - start) * step) / 8, -90, 0)}`;
  }
  d += ` L${edge(51, -73, 0.2)}`;
  for (let step = 8; step >= 0; step--) {
    d += ` L${edge(start + ((60 - start) * step) / 8, -57, 0.4)}`;
  }
  return `${d} Z`;
}

/** Planted at the top, with the wind on it. */
export function WavingFlag({ delay = 0, ...place }: PlaceProps & { delay?: number }) {
  const { clock } = useStage();
  const cloth = useAnimatedProps(() => ({ d: clothFrom(1, clock.get() * 5.5) }));
  const end = useAnimatedProps(() => ({ d: clothFrom(31, clock.get() * 5.5) }));
  return (
    <Planted {...place} box={[-6, -104, 68, 4]} delay={delay}>
      <Path d="M0 0 V-92" stroke="#F6F0FF" strokeWidth={4} strokeLinecap="round" />
      <AnimatedPath animatedProps={cloth} fill="#6334DB" />
      <AnimatedPath animatedProps={end} fill="#8B62F0" />
    </Planted>
  );
}
