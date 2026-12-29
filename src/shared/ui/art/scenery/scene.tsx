import { type ReactNode, useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useClock } from '../../motion';
import { StageContext } from './stage';

// The pieces of the landscapes. Everything is placed on a canvas of 400 by 480, and what does not fit
// is cut from the top and the sides: the ground is always there.

const WIDTH = 400;
const fill = StyleSheet.absoluteFill;

type SceneProps = {
  sky: [top: string, bottom: string];
  height?: number;
  /** What is still. */
  children: ReactNode;
  /** What moves behind it, like the sun, and in front of it. */
  back?: ReactNode;
  front?: ReactNode;
  /** It is on screen. */
  active?: boolean;
};

export function Scene({ sky, height = 480, children, back, front, active = true }: SceneProps) {
  // Two scenes on the same web page must not share their gradients.
  const id = useId();
  const clock = useClock(active);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const canvas = {
    width: '100%',
    height: '100%',
    viewBox: `0 0 ${WIDTH} ${height}`,
    preserveAspectRatio: 'xMidYMax slice',
  } as const;
  // Where that leaves the canvas, for what is placed on its own.
  const scale = Math.max(size.width / WIDTH, size.height / height);
  const left = (size.width - WIDTH * scale) / 2;
  const stage = {
    scale,
    left,
    top: size.height - height * scale,
    from: -left / scale,
    to: (size.width - left) / scale,
    active,
    clock,
  };
  return (
    <StageContext value={stage}>
      <View
        style={fill}
        onLayout={({ nativeEvent: { layout } }) =>
          setSize({ width: layout.width, height: layout.height })
        }
      >
        <Svg {...canvas} style={fill}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset={0} stopColor={sky[0]} />
              <Stop offset={0.75} stopColor={sky[1]} />
            </LinearGradient>
          </Defs>
          {/* Wider and taller than the canvas, for the screens with another shape. */}
          <Rect x={-600} y={-600} width={1600} height={height + 600} fill={`url(#${id})`} />
        </Svg>
        {scale > 0 && back}
        <Svg {...canvas} style={fill}>
          {children}
        </Svg>
        {scale > 0 && front}
      </View>
    </StageContext>
  );
}
