import { View } from 'react-native';
import { Circle, G, Path, Polygon, Rect } from 'react-native-svg';

import { Cloud, Flag, Peak, Pine, Scene } from './scenery';

// The mountains of the welcome, for the screens that have nothing to show yet.

const HEIGHT = 190;

/** A path that starts, with its first signpost. */
function Trail() {
  return (
    <Scene height={HEIGHT} sky={['#5CA7B8', '#DDF1E6']}>
      <Cloud x={104} y={56} size={0.6} color="#F1FAF6" />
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
      <Pine x={48} y={128} size={0.7} lit="#3F8578" shade="#2F6B63" />
      <Pine x={82} y={122} size={0.55} lit="#3F8578" shade="#2F6B63" />
      <Pine x={352} y={122} size={0.7} lit="#3F8578" shade="#2F6B63" />
      <Path d="M-600 156 Q60 122 200 140 T1000 132 V190 H-600 Z" fill="#4C9080" />
      <Path
        d="M214 116 Q246 126 214 138 Q160 152 172 190 H262 Q230 158 250 142 Q268 124 226 115 Z"
        fill="#F3E3BE"
      />
      <G transform="translate(142 170) scale(0.95)">
        <Rect x={-4} y={-66} width={8} height={68} rx={3} fill="#6B4630" />
        <Polygon points="-26,-66 22,-66 36,-52 22,-38 -26,-38" fill="#8B62F0" />
      </G>
    </Scene>
  );
}

/** The top, with its flag. */
function Summit() {
  return (
    <Scene height={HEIGHT} sky={['#6E5FD0', '#FFD9B8']}>
      <Circle cx={200} cy={104} r={58} fill="#FFE9C2" opacity={0.45} />
      <Circle cx={200} cy={104} r={36} fill="#FFF4DC" />
      <Cloud x={78} y={62} size={0.6} color="#EBDDF5" />
      <Cloud x={334} y={50} size={0.5} color="#DCD0F3" />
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
      <Flag x={200} y={88} size={0.72} />
    </Scene>
  );
}

/** A valley in the evening, with everything still ahead. */
function Valley() {
  return (
    <Scene height={HEIGHT} sky={['#C58BC9', '#FFDCCB']}>
      <Circle cx={112} cy={84} r={30} fill="#FFF0D6" />
      <Cloud x={226} y={48} size={0.55} color="#F9DCE6" />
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
      <Pine x={52} y={140} size={0.75} lit="#5D438F" shade="#483377" />
      <Pine x={86} y={136} size={0.55} lit="#5D438F" shade="#483377" />
      <Pine x={356} y={140} size={0.85} lit="#5D438F" shade="#483377" />
      <Path d="M-600 170 Q100 140 220 158 T1000 152 V190 H-600 Z" fill="#4A357D" />
    </Scene>
  );
}

const places = { trail: Trail, summit: Summit, valley: Valley };

/** Only a drawing: the text next to it says what it means. */
export function Landscape({ place }: { place: keyof typeof places }) {
  const Place = places[place];
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      className="h-40 overflow-hidden rounded-3xl"
    >
      <Place />
    </View>
  );
}
