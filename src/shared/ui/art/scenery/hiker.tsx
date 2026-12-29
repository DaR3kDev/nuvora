import {
  Easing,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { useArrival } from '../../motion';
import type { PlaceProps } from './place';
import { AnimatedPath, Piece, useStage } from './stage';

const LEG = 44;
// Out of the component: with another one in each render, the walk would start again.
const WALK = Easing.bezier(0.3, 0.3, 0.6, 1);
const box = [-58, -132, 72, 14] as const;

type Gait = {
  way: SharedValue<number>;
  steps: number;
  /** How far each leg opens, in radians. */
  stride: number;
};

/** Where the legs are at a point of the way. The last step brings them together. */
function gaitAt({ way, steps, stride }: Gait) {
  'worklet';
  const left = 1 - way.get();
  const turn = Math.PI / 2 - left * Math.PI * steps;
  // The foot on the ground stays there, so the body goes down when the legs open.
  const hip = -4 - LEG * Math.cos(stride * Math.cos(turn));
  return { turn, hip, moving: Math.min(left * steps * 1.5, 1) };
}

function legAt(gait: Gait, side: 1 | -1) {
  'worklet';
  const { turn, hip, moving } = gaitAt(gait);
  const phase = side === 1 ? turn : turn + Math.PI;
  const open = gait.stride * Math.cos(phase);
  // The knee only bends to take the foot forward.
  const bend = Math.max(-Math.sin(phase), 0) * 0.95 * moving;
  const x = side * 7;
  const kneeX = x + (LEG / 2) * Math.sin(open + bend * 0.45);
  const kneeY = hip + (LEG / 2) * Math.cos(open + bend * 0.45);
  const footX = kneeX + (LEG / 2) * Math.sin(open - bend * 0.75);
  const footY = kneeY + (LEG / 2) * Math.cos(open - bend * 0.75);
  return { x, hip, kneeX, kneeY, footX, footY, tilt: bend * 0.6 };
}

function Leg({ gait, side, color }: { gait: Gait; side: 1 | -1; color: string }) {
  const leg = useAnimatedProps(() => {
    const { x, hip, kneeX, kneeY, footX, footY } = legAt(gait, side);
    return { d: `M${x} ${hip} L${kneeX} ${kneeY} L${footX} ${footY - 2}` };
  });
  const boot = useAnimatedProps(() => {
    const { footX, footY, tilt } = legAt(gait, side);
    // The heel comes up first.
    const heel = `${footX - 4 * Math.cos(tilt)} ${footY + 2 - 4 * Math.sin(tilt)}`;
    return { d: `M${heel} L${footX + 6 * Math.cos(tilt)} ${footY + 2 + 6 * Math.sin(tilt)}` };
  });
  return (
    <>
      <AnimatedPath
        animatedProps={leg}
        stroke={color}
        strokeWidth={13}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <AnimatedPath animatedProps={boot} stroke="#120E2C" strokeWidth={8} strokeLinecap="round" />
    </>
  );
}

// Takes the gait: an animation only follows the values that it is given.
function handAt(gait: Gait) {
  'worklet';
  const { turn, hip } = gaitAt(gait);
  const reach = -Math.cos(turn);
  return { reach, lift: Math.max(Math.sin(turn), 0), x: 35 + 8 * reach, y: hip - 15, hip };
}

/** The arm goes with the leg of the other side, and leans on the pole. */
function Arm({ gait }: { gait: Gait }) {
  const pole = useAnimatedProps(() => {
    const { reach, lift, x, y } = handAt(gait);
    const { moving } = gaitAt(gait);
    return { d: `M${x} ${y} L${41 + 18 * reach} ${-lift * moving * 9}` };
  });
  const arm = useAnimatedProps(() => {
    const { reach, x, y, hip } = handAt(gait);
    return { d: `M12 ${hip - 36} L${25 + 3 * reach} ${hip - 20} L${x} ${y}` };
  });
  const hand = useAnimatedProps(() => {
    const { x, y } = handAt(gait);
    return { d: `M${x} ${y} l0.1 0` };
  });
  return (
    <>
      <AnimatedPath animatedProps={pole} stroke="#E9DFC9" strokeWidth={2.6} strokeLinecap="round" />
      <AnimatedPath
        animatedProps={arm}
        stroke="#2A3F78"
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <AnimatedPath animatedProps={hand} stroke="#E3A982" strokeWidth={9} strokeLinecap="round" />
    </>
  );
}

type HikerProps = PlaceProps & {
  /** How far away the walk starts. */
  from: { x: number; y: number };
};

/** Seen from behind. Walks to the point where it is placed, and once there looks at what is ahead. */
export function Hiker({ from, ...place }: HikerProps) {
  const { active, clock, scale } = useStage();
  const unit = scale * (place.size ?? 1);
  const distance = Math.abs(from.x) / (place.size ?? 1);
  // As many steps as the way needs, so the feet do not slide.
  const steps = Math.max(Math.round(distance / 34), 1);
  const stride = Math.asin(Math.min(distance / steps / (2 * LEG), 0.6));
  const way = useArrival(active, {
    delay: 250,
    duration: 500 + steps * 520,
    easing: WALK,
  });
  const gait = { way, steps, stride };

  const farX = from.x * scale;
  const farY = from.y * scale;
  const walk = useAnimatedStyle(() => ({
    transform: [{ translateX: (1 - way.get()) * farX }, { translateY: (1 - way.get()) * farY }],
  }));
  const body = useAnimatedStyle(() => {
    const { turn, hip, moving } = gaitAt({ way, steps, stride });
    const breath = Math.sin(clock.get() * 1.9) * (1 - moving);
    return {
      transform: [
        { translateX: (1 - way.get()) * farX },
        { translateY: (1 - way.get()) * farY },
        { translateY: (hip + 4 + LEG) * unit },
        { rotate: `${moving * (2.5 + Math.sin(turn * 2) * 1.2)}deg` },
        { scaleY: 1 + breath * 0.012 },
      ],
    };
  });
  const head = useAnimatedStyle(() => {
    const { hip, moving } = gaitAt({ way, steps, stride });
    // Looks to one side and to the other, without hurry.
    const look = Math.min(Math.max(Math.sin(clock.get() * 0.55) * 2, -1), 1) * (1 - moving);
    const breath = Math.sin(clock.get() * 1.9) * (1 - moving);
    return {
      transform: [
        { translateX: (1 - way.get()) * farX },
        { translateY: (1 - way.get()) * farY },
        { translateX: (look * 1.8 + moving * 4) * unit },
        { translateY: (hip + 4 + LEG - breath) * unit },
        { rotate: `${look * 1.2}deg` },
      ],
    };
  });

  return (
    <>
      <Piece {...place} box={box} style={walk}>
        <Ellipse cx={4} cy={2} rx={34} ry={5} fill="#1D1740" opacity={0.35} />
        <Arm gait={gait} />
        <Leg gait={gait} side={1} color="#1B163D" />
        <Leg gait={gait} side={-1} color="#231C4B" />
      </Piece>
      <Piece {...place} box={[-30, -100, 30, 4]} style={body}>
        <Path d="M-17 -88 Q0 -98 17 -88 L16 -44 H-16 Z" fill="#35509A" />
        {/* The backpack, with its bedroll. */}
        <Rect x={-18} y={-92} width={33} height={44} rx={9} fill="#C4523B" />
        <Path d="M3 -92 H6 Q15 -92 15 -83 V-57 Q15 -48 6 -48 H3 Z" fill="#9A3B2C" />
        <Rect x={-13} y={-68} width={23} height={15} rx={4} fill="#DB6F52" />
        <Rect x={-21} y={-53} width={39} height={10} rx={5} fill="#F0C978" />
      </Piece>
      <Piece {...place} box={[-16, -128, 16, 4]} style={head}>
        <Circle cx={0} cy={-104} r={10} fill="#E3A982" />
        <Path d="M-11 -103 Q-12 -119 0 -119 Q12 -119 11 -103 Q0 -99 -11 -103 Z" fill="#F2B95C" />
        <Circle cx={0} cy={-120} r={3.6} fill="#FFF3D9" />
      </Piece>
    </>
  );
}
