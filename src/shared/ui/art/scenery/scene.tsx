import { type ReactNode, useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Drift } from '../../motion';

// The pieces of the landscapes. Everything is placed on a canvas of 400 by 480, and what does not fit
// is cut from the top and the sides: the ground is always there.

type SceneProps = {
  sky: [top: string, bottom: string];
  height?: number;
  children: ReactNode;
  /** In front of the rest, and with them the drawing moves: they walk in when it is `active`. */
  clouds?: ReactNode;
  walker?: ReactNode;
  active?: boolean;
};

export function Scene({ sky, height = 480, children, clouds, walker, active = true }: SceneProps) {
  // Two scenes on the same web page must not share their gradients.
  const id = useId();
  const canvas = {
    width: '100%',
    height: '100%',
    viewBox: `0 0 400 ${height}`,
    preserveAspectRatio: 'xMidYMax slice',
  } as const;
  return (
    <>
      <Svg {...canvas}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset={0} stopColor={sky[0]} />
            <Stop offset={0.75} stopColor={sky[1]} />
          </LinearGradient>
        </Defs>
        {/* Wider and taller than the canvas, for the screens with another shape. */}
        <Rect x={-600} y={-600} width={1600} height={height + 600} fill={`url(#${id})`} />
        {children}
      </Svg>
      {clouds && (
        <Drift active={active} from={28} style={StyleSheet.absoluteFill}>
          <Svg {...canvas}>{clouds}</Svg>
        </Drift>
      )}
      {walker && (
        <Drift active={active} from={-36} style={StyleSheet.absoluteFill}>
          <Svg {...canvas}>{walker}</Svg>
        </Drift>
      )}
    </>
  );
}
