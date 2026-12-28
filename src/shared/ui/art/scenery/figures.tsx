import { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { at, type PlaceProps } from './place';

/** Seen from behind, looking at what is ahead. Stands on the point where it is placed. */
export function Hiker(place: PlaceProps) {
  return (
    <G transform={at(place)}>
      <Ellipse cx={4} cy={1} rx={34} ry={5} fill="#1D1740" opacity={0.35} />
      {/* The pole, and the arm that holds it. */}
      <Path d="M35 -64 L41 0" stroke="#E9DFC9" strokeWidth={2.6} strokeLinecap="round" />
      <Path
        d="M12 -84 L25 -68 L35 -63"
        stroke="#2A3F78"
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx={36} cy={-62} r={4.5} fill="#E3A982" />
      <Path d="M-13 -48 L-15 -4 H-3 L0 -38 L5 -4 H17 L13 -48 Z" fill="#231C4B" />
      <Path d="M-18 -5 H-2 V2 H-20 Q-20 -3 -18 -5 Z M4 -5 H18 Q22 -3 22 2 H4 Z" fill="#120E2C" />
      <Path d="M-17 -88 Q0 -98 17 -88 L16 -44 H-16 Z" fill="#35509A" />
      {/* The backpack, with its bedroll. */}
      <Rect x={-18} y={-92} width={33} height={44} rx={9} fill="#C4523B" />
      <Path d="M3 -92 H6 Q15 -92 15 -83 V-57 Q15 -48 6 -48 H3 Z" fill="#9A3B2C" />
      <Rect x={-13} y={-68} width={23} height={15} rx={4} fill="#DB6F52" />
      <Rect x={-21} y={-53} width={39} height={10} rx={5} fill="#F0C978" />
      <Circle cx={0} cy={-104} r={10} fill="#E3A982" />
      <Path d="M-11 -103 Q-12 -119 0 -119 Q12 -119 11 -103 Q0 -99 -11 -103 Z" fill="#F2B95C" />
      <Circle cx={0} cy={-120} r={3.6} fill="#FFF3D9" />
    </G>
  );
}

type CrateProps = PlaceProps & {
  /** How much of it is full, from 0 to 1. */
  full: number;
  color: string;
};

/** A pocket as the app draws them: an open box that fills up, and closes once it is full. */
export function Crate({ full, color, ...place }: CrateProps) {
  const closed = full === 1;
  const height = 58 * full;
  return (
    <G transform={at(place)}>
      <Ellipse cx={0} cy={1} rx={42} ry={5} fill="#1D1740" opacity={0.3} />
      <Rect x={-34} y={-62} width={68} height={62} rx={9} fill="#F6F0FF" />
      <Rect x={-30} y={-2 - height} width={60} height={height} rx={6} fill={color} />
      <Rect
        x={-38}
        y={-72}
        width={76}
        height={10}
        rx={4}
        fill={closed ? color : '#DCD1F5'}
        transform={closed ? undefined : 'rotate(-14 -38 -62)'}
      />
      {closed && (
        <Path
          d="M-10 -32 L-3 -25 L11 -40"
          stroke="#FFFFFF"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </G>
  );
}

/** With someone inside: the light is on. */
export function Tent(place: PlaceProps) {
  return (
    <G transform={at(place)}>
      <Ellipse cx={6} cy={2} rx={92} ry={9} fill="#F2B95C" opacity={0.22} />
      <Polygon points="0,-78 -68,0 40,0" fill="#E98B4E" />
      <Polygon points="0,-78 40,0 78,0 30,-70" fill="#A84A35" />
      <Polygon points="-6,-56 -32,0 16,0" fill="#FFE2A0" />
      <Polygon points="-6,-56 -8,0 -32,0" fill="#FBC765" />
      <Path d="M0 -78 L-4 -86 M30 -70 L36 -77" stroke="#F6E6C8" strokeWidth={3} />
    </G>
  );
}

type FlagProps = PlaceProps & { /** For one that is not in front of a landscape. */ pole?: string };

export function Flag({ pole = '#F6F0FF', ...place }: FlagProps) {
  return (
    <G transform={at(place)}>
      <Path d="M0 0 V-92" stroke={pole} strokeWidth={4} strokeLinecap="round" />
      <Path
        d="M2 -91 Q18 -100 32 -90 T60 -88 L52 -72 L60 -56 Q46 -50 32 -58 T2 -58 Z"
        fill="#6334DB"
      />
      <Path d="M32 -90 T60 -88 L52 -72 L60 -56 Q46 -50 32 -58 Z" fill="#8B62F0" />
    </G>
  );
}
