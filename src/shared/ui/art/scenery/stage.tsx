import { createContext, type ReactNode, useContext } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { PlaceProps } from './place';

type Stage = {
  /** What a unit of the canvas measures on screen, and where the canvas starts. */
  scale: number;
  left: number;
  top: number;
  /** The part of the canvas in sight, from side to side. */
  from: number;
  to: number;
  active: boolean;
  /** Seconds, the same for everything that moves in the scene. */
  clock: SharedValue<number>;
};

export const StageContext = createContext<Stage | null>(null);

export function useStage() {
  const stage = useContext(StageContext);
  if (!stage) throw new Error('This piece goes in the front or the back of a scene.');
  return stage;
}

export const AnimatedPath = Animated.createAnimatedComponent(Path);

type PieceProps = PlaceProps & {
  /** What it takes up around the point where it is placed: left, top, right and bottom. */
  box: readonly [number, number, number, number];
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
  children: ReactNode;
};

/** What moves on its own. As small as it can be, and it turns around the point where it is placed. */
export function Piece({ x, y, size = 1, box, style, children }: PieceProps) {
  const { scale, left, top } = useStage();
  const [x0, y0, x1, y1] = box;
  const unit = scale * size;
  const width = x1 - x0;
  const height = y1 - y0;
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: left + x * scale + x0 * unit,
          top: top + y * scale + y0 * unit,
          width: width * unit,
          height: height * unit,
          transformOrigin: `${(-x0 / width) * 100}% ${(-y0 / height) * 100}%`,
        },
        style,
      ]}
    >
      <Svg width="100%" height="100%" viewBox={`${x0} ${y0} ${width} ${height}`}>
        {children}
      </Svg>
    </Animated.View>
  );
}
