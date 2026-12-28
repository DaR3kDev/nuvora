import { useId } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

// One half of the mark. The other half is the same shape turned 180° around the center.
const half =
  'M454 1478V735C454 580 580 454 735 454C810 454 882 484 935 536L1165 767L1009 923L779 694C743 659 682 684 682 735V1250Z';

const start = '#6334DB';
const end = '#B995FF';

/** Nuvora's mark in its brand violet, on a transparent background. */
export function Logo({ size = 32 }: { size?: number }) {
  // Two logos on the same web page must not share their gradients.
  const id = useId();
  return (
    <Svg width={size} height={size} viewBox="454 454 1024 1024" accessibilityLabel="Nuvora">
      <Defs>
        <LinearGradient
          id={`${id}a`}
          gradientUnits="userSpaceOnUse"
          x1={454}
          y1={1478}
          x2={1165}
          y2={767}
        >
          <Stop offset={0} stopColor={start} />
          <Stop offset={1} stopColor={end} />
        </LinearGradient>
        <LinearGradient
          id={`${id}b`}
          gradientUnits="userSpaceOnUse"
          x1={1165}
          y1={767}
          x2={454}
          y2={1478}
        >
          <Stop offset={0} stopColor={start} />
          <Stop offset={1} stopColor={end} />
        </LinearGradient>
      </Defs>
      <Path d={half} fill={`url(#${id}a)`} />
      <Path d={half} fill={`url(#${id}b)`} transform="rotate(180 966 966)" />
    </Svg>
  );
}
