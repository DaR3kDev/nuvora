import { Circle, G, Path, Polygon, Rect } from 'react-native-svg';

import { at, type PlaceProps } from './place';

const points = (...pairs: [number, number][]) => pairs.map((pair) => pair.join()).join(' ');

type PeakProps = {
  /** Where its top is. */
  x: number;
  y: number;
  /** How far it reaches to each side of its top. */
  left: number;
  right: number;
  base?: number;
  lit: string;
  shade: string;
  snow?: [lit: string, shade: string];
};

/** A mountain with the light on its left side. */
export function Peak({ x, y, left, right, base = 480, lit, shade, snow }: PeakProps) {
  const h = base - y;
  return (
    <>
      <Polygon points={points([x, y], [x - left, base], [x + right, base])} fill={lit} />
      <Polygon
        points={points(
          [x, y],
          [x - left * 0.06, y + h * 0.2],
          [x + right * 0.1, y + h * 0.42],
          [x - left * 0.04, y + h * 0.62],
          [x + right * 0.14, base],
          [x + right, base],
        )}
        fill={shade}
      />
      {snow && (
        <>
          <Polygon
            points={points(
              [x, y],
              [x - left * 0.3, y + h * 0.3],
              [x - left * 0.16, y + h * 0.25],
              [x - left * 0.08, y + h * 0.36],
              [x + right * 0.06, y + h * 0.26],
            )}
            fill={snow[0]}
          />
          <Polygon
            points={points(
              [x, y],
              [x - left * 0.05, y + h * 0.18],
              [x + right * 0.05, y + h * 0.31],
              [x + right * 0.15, y + h * 0.23],
              [x + right * 0.27, y + h * 0.27],
            )}
            fill={snow[1]}
          />
        </>
      )}
    </>
  );
}

export function Cloud({ color, ...place }: PlaceProps & { color: string }) {
  return (
    <G transform={at(place)} fill={color}>
      <Rect x={-58} y={-14} width={116} height={20} rx={10} />
      <Circle cx={-24} cy={-16} r={17} />
      <Circle cx={6} cy={-24} r={24} />
      <Circle cx={32} cy={-13} r={14} />
      <Rect x={-86} y={2} width={92} height={9} rx={4.5} />
    </G>
  );
}

/** Stands on the point where it is placed. */
export function Pine({ lit, shade, ...place }: PlaceProps & { lit: string; shade: string }) {
  return (
    <G transform={at(place)}>
      <Rect x={-3} y={-12} width={6} height={14} fill={shade} />
      <Path d="M0 -86 L15 -56 H9 L22 -32 H13 L28 -8 H-28 L-13 -32 H-22 L-9 -56 H-15 Z" fill={lit} />
      <Path d="M0 -86 L15 -56 H9 L22 -32 H13 L28 -8 H4 L8 -30 L-1 -34 L5 -56 Z" fill={shade} />
    </G>
  );
}

const stars = [
  [38, 60, 1.6],
  [92, 118, 1.2],
  [130, 42, 2],
  [176, 96, 1.3],
  [214, 34, 1.5],
  [262, 128, 1.2],
  [352, 150, 1.8],
  [372, 52, 1.3],
  [60, 176, 1.3],
  [318, 196, 1.1],
] as const;

/** Every other one, so each half can shine on its own. */
export function Stars({ half }: { half: 0 | 1 }) {
  return stars
    .filter((_, index) => index % 2 === half)
    .map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#FFF6DC" />);
}
