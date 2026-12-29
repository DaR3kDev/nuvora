import { useIsFocused } from '@react-navigation/native';
import { View } from 'react-native';
import { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { useScreenSize } from '../layout/screen-size';

import {
  Deer,
  DriftingCloud,
  Flock,
  Peak,
  Planted,
  Rabbit,
  Rising,
  Scene,
  SwayingPine,
  WavingFlag,
} from './scenery';

// The mountains of the welcome, for the screens that have nothing to show yet.

const HEIGHT = 190;

type PlaceProps = { active: boolean };

/** A path that starts, with its first signpost. */
function Trail({ active }: PlaceProps) {
  return (
    <Scene
      active={active}
      height={HEIGHT}
      sky={['#5CA7B8', '#DDF1E6']}
      front={
        <>
          <DriftingCloud x={104} y={56} size={0.6} color="#F1FAF6" />
          <Flock y={52} color="#2F6B63" />
          <SwayingPine x={48} y={128} size={0.7} lit="#3F8578" shade="#2F6B63" />
          <SwayingPine x={82} y={122} size={0.55} lit="#3F8578" shade="#2F6B63" />
          <SwayingPine x={352} y={122} size={0.7} lit="#3F8578" shade="#2F6B63" />
          <Planted x={142} y={170} size={0.95} box={[-30, -72, 40, 4]} delay={300}>
            <Rect x={-4} y={-66} width={8} height={68} rx={3} fill="#6B4630" />
            <Polygon points="-26,-66 22,-66 36,-52 22,-38 -26,-38" fill="#8B62F0" />
          </Planted>
          <Rabbit y={176} />
        </>
      }
    >
      <Peak
        x={286}
        y={36}
        left={120}
        right={130}
        base={190}
        lit="#93C9C4"
        shade="#75B2B1"
        snow={['#FBFFFD', '#CFE8E3']}
      />
      <Path d="M-600 124 Q100 84 220 112 T1000 96 V190 H-600 Z" fill="#6DAE9B" />
      <Path d="M-600 156 Q60 122 200 140 T1000 132 V190 H-600 Z" fill="#4C9080" />
      <Path
        d="M214 116 Q246 126 214 138 Q160 152 172 190 H262 Q230 158 250 142 Q268 124 226 115 Z"
        fill="#F3E3BE"
      />
    </Scene>
  );
}

/** The top, with its flag. */
function Summit({ active }: PlaceProps) {
  return (
    <Scene
      active={active}
      height={HEIGHT}
      sky={['#6E5FD0', '#FFD9B8']}
      back={
        <Rising x={200} y={104} reach={59}>
          <Circle r={58} fill="#FFE9C2" opacity={0.45} />
          <Circle r={36} fill="#FFF4DC" />
        </Rising>
      }
      front={
        <>
          <DriftingCloud x={78} y={62} size={0.6} color="#EBDDF5" />
          <DriftingCloud x={334} y={50} size={0.5} color="#DCD0F3" />
          <WavingFlag x={200} y={88} size={0.72} />
        </>
      }
    >
      <Peak x={52} y={104} left={110} right={110} base={190} lit="#A690D8" shade="#8C76C8" />
      <Peak x={352} y={98} left={110} right={120} base={190} lit="#A690D8" shade="#8C76C8" />
      <Peak
        x={200}
        y={86}
        left={150}
        right={150}
        base={190}
        lit="#5B4EAE"
        shade="#41368A"
        snow={['#FBF9FF', '#D3CBF3']}
      />
    </Scene>
  );
}

/** A valley in the evening, with everything still ahead. */
function Valley({ active }: PlaceProps) {
  return (
    <Scene
      active={active}
      height={HEIGHT}
      sky={['#C58BC9', '#FFDCCB']}
      back={
        <Rising x={112} y={84} reach={31}>
          <Circle r={30} fill="#FFF0D6" />
        </Rising>
      }
      front={
        <>
          <DriftingCloud x={226} y={48} size={0.55} color="#F9DCE6" />
          <Flock y={66} color="#7E5CAE" />
          <SwayingPine x={52} y={140} size={0.75} lit="#5D438F" shade="#483377" />
          <SwayingPine x={86} y={136} size={0.55} lit="#5D438F" shade="#483377" />
          <SwayingPine x={356} y={140} size={0.85} lit="#5D438F" shade="#483377" />
          <Deer x={196} y={164} size={0.95} />
        </>
      }
    >
      <Peak x={20} y={84} left={120} right={120} base={190} lit="#C79AD2" shade="#B184C4" />
      <Peak
        x={302}
        y={34}
        left={130}
        right={150}
        base={190}
        lit="#A97CC6"
        shade="#8661B0"
        snow={['#FFF7F3', '#E9CBE4']}
      />
      <Path d="M-600 136 Q60 106 200 130 T1000 114 V190 H-600 Z" fill="#7E5CAE" />
      <Path d="M-600 170 Q100 140 220 158 T1000 152 V190 H-600 Z" fill="#4A357D" />
    </Scene>
  );
}

const places = { trail: Trail, summit: Summit, valley: Valley };

/** Only a drawing: the text next to it says what it means. */
export function Landscape({ place }: { place: keyof typeof places }) {
  const Place = places[place];
  const focused = useIsFocused();
  // Wider, it would lose the tops of the mountains.
  const { roomy } = useScreenSize();
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      className={`overflow-hidden rounded-3xl ${roomy ? 'h-64' : 'h-40'}`}
    >
      <Place active={focused} />
    </View>
  );
}
