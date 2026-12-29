import { Ellipse, G, Path, Polygon } from 'react-native-svg';

import { at, type PlaceProps } from './place';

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
