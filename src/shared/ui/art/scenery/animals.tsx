import { type SharedValue, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Ellipse, Path } from 'react-native-svg';

import type { PlaceProps } from './place';
import { AnimatedPath, Piece, useStage } from './stage';

/** From 0 to 1 between two moments, without jerks. */
function between(at: number, from: number, to: number) {
  'worklet';
  const part = Math.min(Math.max((at - from) / (to - from), 0), 1);
  return part * part * (3 - 2 * part);
}

/** A quick shake now and then. */
function flick(clock: number, every: number, late: number) {
  'worklet';
  const at = (clock + late) % every;
  return at < 0.45 ? Math.sin((at / 0.45) * Math.PI * 3) : 0;
}

const SHOULDER = { x: 17, y: -49 };

/** Where the head is: up to look around, or down to the grass. */
function headAt(clock: number) {
  'worklet';
  const at = clock % 12;
  const down = between(at, 2.6, 4.2) * (1 - between(at, 9, 10.3));
  const bite = Math.sin(clock * 5) * 0.035 * down;
  const angle = -1.15 + down * 2.15 + bite;
  const neck = 31 + down * 9;
  return {
    down,
    x: SHOULDER.x + neck * Math.cos(angle),
    y: SHOULDER.y + neck * Math.sin(angle),
    turn: 6 + down * 52 + bite * 60,
  };
}

/** Grazes, and every so often lifts its head to listen. */
export function Deer(place: PlaceProps) {
  const { clock, scale } = useStage();
  const unit = scale * (place.size ?? 1);
  const neck = useAnimatedProps(() => {
    const { x, y } = headAt(clock.get());
    return { d: `M${SHOULDER.x - 3} ${SHOULDER.y + 3} L${x} ${y}` };
  });
  const tail = useAnimatedProps(() => {
    const wag = flick(clock.get(), 4.3, 1);
    return { d: `M-26 -50 L${-32 - Math.abs(wag) * 2} ${-44 - wag * 5}` };
  });
  const ears = useAnimatedProps(() => {
    const twitch = flick(clock.get(), 3.1, 0.4) * 3;
    return { d: `M-4 -5 L${-13 + twitch} ${-9 - twitch} M-1 -7 L${-8 - twitch * 0.6} -14` };
  });
  const head = useAnimatedStyle(() => {
    const { x, y, turn } = headAt(clock.get());
    return {
      transform: [{ translateX: x * unit }, { translateY: y * unit }, { rotate: `${turn}deg` }],
    };
  });
  return (
    <>
      <Piece {...place} box={[-40, -92, 62, 6]}>
        <Ellipse cx={0} cy={1} rx={32} ry={4} fill="#1D1740" opacity={0.3} />
        <Path
          d="M-15 -40 L-19 -20 L-15 0 M12 -40 L11 -20 L9 0"
          stroke="#8A4F35"
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <AnimatedPath animatedProps={tail} stroke="#FFF1DF" strokeWidth={6} strokeLinecap="round" />
        <AnimatedPath
          animatedProps={neck}
          stroke="#C27A4E"
          strokeWidth={11}
          strokeLinecap="round"
        />
        <Path
          d="M-28 -45 Q-28 -57 -15 -56 Q2 -52 15 -57 Q27 -55 24 -42 Q20 -32 6 -34 Q-10 -31 -20 -32 Q-28 -36 -28 -45 Z"
          fill="#C27A4E"
        />
        <Path d="M20 -36 Q14 -32 6 -34 Q-8 -31 -17 -32 Q0 -40 20 -36 Z" fill="#E9B98F" />
        <Path
          d="M-21 -40 L-26 -21 L-23 0 M18 -40 L18 -20 L17 0"
          stroke="#A9653F"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Circle cx={-12} cy={-49} r={1.6} fill="#F3D2B0" />
        <Circle cx={-4} cy={-46} r={1.6} fill="#F3D2B0" />
        <Circle cx={4} cy={-49} r={1.6} fill="#F3D2B0" />
      </Piece>
      <Piece {...place} box={[-22, -36, 22, 12]} style={head}>
        <Path
          d="M-1 -7 Q-7 -18 -2 -30 M-4 -17 L-12 -24 M2 -7 Q0 -18 8 -27 M2 -17 L-1 -24"
          stroke="#B5835A"
          strokeWidth={2.2}
          strokeLinecap="round"
          fill="none"
        />
        <AnimatedPath
          animatedProps={ears}
          stroke="#A9653F"
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <Path d="M-6 -4 Q-3 -9 4 -7 L15 -1 Q18 2 14 5 L3 6 Q-6 6 -6 -4 Z" fill="#C27A4E" />
        <Path d="M9 5.6 L14 5 Q18 2 15 -1 L11 -3 Z" fill="#E9B98F" />
        <Circle cx={16} cy={1.4} r={1.7} fill="#2A1A22" />
        <Circle cx={4} cy={-2.6} r={1.5} fill="#2A1A22" />
      </Piece>
    </>
  );
}

const HOP = { seconds: 0.62, reach: 27 };
const REST = 4;

type Way = { clock: SharedValue<number>; from: number; to: number };

/** It is sitting when the drawing appears, goes on its way, and comes back in by the other side. */
function hopAt({ clock, from, to }: Way) {
  'worklet';
  const start = from - 30;
  const hops = Math.ceil((to + 30 - start) / HOP.reach);
  const before = Math.round(hops * 0.5);
  const cycle = hops * HOP.seconds + REST + 3;
  const at = (clock.get() + before * HOP.seconds) % cycle;
  const sitting = at >= before * HOP.seconds && at < before * HOP.seconds + REST;
  const moving = at < before * HOP.seconds ? at : Math.max(at - REST, before * HOP.seconds);
  const count = Math.min(moving / HOP.seconds, hops);
  const hop = Math.floor(count);
  // It gathers itself on the ground, and then jumps.
  const air = sitting ? 0 : Math.min(Math.max((count - hop - 0.28) / 0.62, 0), 1);
  const up = 4 * air * (1 - air);
  return { sitting, air, up, x: start + (hop + air) * HOP.reach };
}

/** Goes by in hops, and stops halfway to listen. */
export function Rabbit({ y, size = 1 }: { y: number; size?: number }) {
  const { clock, scale, from, to } = useStage();
  const unit = scale * size;
  const way = { clock, from, to };
  const place = { x: 0, y, size };
  const shadow = useAnimatedStyle(() => {
    const { x, up } = hopAt(way);
    return {
      opacity: 1 - up * 0.5,
      transform: [{ translateX: x * scale }, { scaleX: 1 - up * 0.25 }],
    };
  });
  const body = useAnimatedStyle(() => {
    const { sitting, x, air, up } = hopAt(way);
    const flying = air > 0 && air < 1;
    // Nose up when it takes off, and down to land on its front legs.
    const turn = flying ? Math.sin((air - 0.5) * Math.PI) * 17 * Math.min(up * 3, 1) : 0;
    const breath = sitting ? Math.sin(clock.get() * 6) * 0.012 : 0;
    return {
      transform: [
        { translateX: x * scale },
        { translateY: -up * 15 * unit },
        { rotate: `${turn}deg` },
        { scaleX: 1 + up * 0.08 },
        { scaleY: 1 - up * 0.05 + breath },
      ],
    };
  });
  const back = useAnimatedProps(() => {
    const { air, up } = hopAt(way);
    // They push back, and come forward to land.
    const push = Math.sin(Math.min(air * 1.6, 1) * Math.PI) * up;
    return { d: `M-7 -7 L${-9 - push * 7} ${-3 + push * 2} L${-1 - push * 19} ${-1.5 + push * 2}` };
  });
  const front = useAnimatedProps(() => {
    const { up } = hopAt(way);
    return { d: `M8 -8 L${9 + up * 8} ${-1.5 - up * 2}` };
  });
  const ears = useAnimatedProps(() => {
    const { sitting, up } = hopAt(way);
    const twitch = sitting ? flick(clock.get(), 1.7, 0.6) * 2.5 : 0;
    // The air takes them back.
    return {
      d: `M10 -24 Q${8 - up * 5} -31 ${7 - up * 11 + twitch} ${-38 + up * 9} M13 -24 Q${13 - up * 5} -31 ${14 - up * 12 - twitch * 0.5} ${-38 + up * 8}`,
    };
  });
  return (
    <>
      <Piece {...place} box={[-20, -4, 22, 5]} style={shadow}>
        <Ellipse cx={1} cy={0.5} rx={18} ry={3} fill="#16352F" opacity={0.35} />
      </Piece>
      <Piece {...place} box={[-32, -46, 28, 8]} style={body}>
        <AnimatedPath
          animatedProps={ears}
          stroke="#8C6248"
          strokeWidth={4.6}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={-15} cy={-11} r={4.2} fill="#FFF6E8" />
        <AnimatedPath
          animatedProps={front}
          stroke="#8C6248"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Path
          d="M-15 -8 Q-14 -20 -2 -20 Q8 -20 13 -13 Q13 -4 5 -3 H-9 Q-15 -3 -15 -8 Z"
          fill="#A97B5C"
        />
        <Circle cx={-7} cy={-8.5} r={6.5} fill="#8C6248" />
        <AnimatedPath
          animatedProps={back}
          stroke="#8C6248"
          strokeWidth={4.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Ellipse cx={13} cy={-19} rx={7.5} ry={6.6} fill="#A97B5C" />
        <Ellipse cx={17.5} cy={-16.8} rx={3.4} ry={2.8} fill="#E8CDB2" />
        <Circle cx={14.6} cy={-20.6} r={1.3} fill="#221620" />
        <Circle cx={20.4} cy={-18} r={1} fill="#221620" />
      </Piece>
    </>
  );
}
