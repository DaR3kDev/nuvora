import { Circle, G, Path, Polygon, Rect } from 'react-native-svg';

import { Cloud, Crate, Flag, Hiker, Peak, Pine, Scene, Stars, Tent } from '~/shared/ui';

// One walk, from the first look at the mountains to the top. The colors are those of the logo as the
// day goes by, and do not follow the theme: it is a drawing.

export type SceneryProps = { /** Its section is on screen. */ active: boolean };

const snow: [string, string] = ['#FBF9FF', '#D3CBF3'];

/** In the morning, with the whole way ahead. */
export function ViewpointScene({ active }: SceneryProps) {
  return (
    <Scene
      active={active}
      sky={['#7D76D6', '#D9CFF7']}
      clouds={
        <>
          <Cloud x={110} y={92} color="#EFEAFD" />
          <Cloud x={336} y={148} size={0.6} color="#E6DFFB" />
        </>
      }
      walker={<Hiker x={128} y={396} size={1.25} />}
    >
      <Circle cx={300} cy={120} r={34} fill="#FFF3DC" />
      <Peak x={70} y={196} left={150} right={140} lit="#B4ABE6" shade="#9F95DB" />
      <Peak x={352} y={182} left={150} right={160} lit="#B4ABE6" shade="#9F95DB" />
      <Peak x={214} y={130} left={168} right={176} lit="#8F83D6" shade="#6C5FBD" snow={snow} />
      <Peak x={26} y={280} left={130} right={150} lit="#6A5DBB" shade="#54489F" />
      <Peak x={392} y={262} left={150} right={120} lit="#6A5DBB" shade="#54489F" />
      <Path d="M-600 366 Q80 322 210 350 T1000 330 V480 H-600 Z" fill="#CFC6F1" />
      <Path
        d="M206 350 Q170 366 214 382 T190 440 H262 Q270 404 238 384 T218 350 Z"
        fill="#EDE8FC"
      />
      <Pine x={38} y={398} lit="#4A3F93" shade="#372E75" />
      <Pine x={350} y={392} size={1.15} lit="#4A3F93" shade="#372E75" />
      <Pine x={388} y={410} size={0.85} lit="#41377F" shade="#2F2765" />
      <Path d="M-600 420 Q60 372 180 398 T1000 402 V480 H-600 Z" fill="#372E75" />
    </Scene>
  );
}

const marks = [
  [286, 372, 0.7],
  [152, 334, 0.55],
  [252, 304, 0.42],
] as const;

/** Each step of the way leaves its mark. */
export function TrailScene({ active }: SceneryProps) {
  return (
    <Scene
      active={active}
      sky={['#5CA7B8', '#DDF1E6']}
      clouds={
        <>
          <Cloud x={92} y={110} size={0.9} color="#F1FAF6" />
          <Cloud x={318} y={74} size={0.75} color="#E4F4EE" />
        </>
      }
      walker={<Hiker x={196} y={414} />}
    >
      <Peak
        x={120}
        y={150}
        left={170}
        right={180}
        lit="#93C9C4"
        shade="#75B2B1"
        snow={['#FBFFFD', '#CFE8E3']}
      />
      <Peak
        x={322}
        y={186}
        left={150}
        right={170}
        lit="#7FBBB8"
        shade="#5F9FA2"
        snow={['#FBFFFD', '#CFE8E3']}
      />
      <Path d="M-600 300 Q100 250 220 284 T1000 262 V480 H-600 Z" fill="#6DAE9B" />
      <Pine x={60} y={300} size={0.6} lit="#3F8578" shade="#2F6B63" />
      <Pine x={94} y={296} size={0.5} lit="#3F8578" shade="#2F6B63" />
      <Pine x={330} y={294} size={0.6} lit="#3F8578" shade="#2F6B63" />
      <Pine x={362} y={302} size={0.75} lit="#3F8578" shade="#2F6B63" />
      <Path d="M-600 356 Q40 300 190 330 T1000 316 V480 H-600 Z" fill="#4C9080" />
      <Path
        d="M228 282 Q270 292 226 306 Q150 326 196 346 Q300 368 254 398 Q206 424 120 480 H268 Q320 420 326 392 Q326 352 226 334 Q204 326 254 308 Q300 290 236 282 Z"
        fill="#F3E3BE"
      />
      <Pine x={30} y={392} size={1.3} lit="#2F6B63" shade="#22524D" />
      <Pine x={380} y={396} size={1.2} lit="#2F6B63" shade="#22524D" />
      {marks.map(([x, y, size]) => (
        <G key={x} transform={`translate(${x} ${y}) scale(${size})`}>
          <Rect x={-4} y={-66} width={8} height={68} rx={3} fill="#6B4630" />
          <Polygon points="-26,-66 22,-66 36,-52 22,-38 -26,-38" fill="#8B62F0" />
          <Path
            d="M-14 -53 L-7 -46 L6 -59"
            stroke="#FFFFFF"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </G>
      ))}
    </Scene>
  );
}

/** A stop to set things apart, each in its box. */
export function CampScene({ active }: SceneryProps) {
  return (
    <Scene
      active={active}
      sky={['#C58BC9', '#FFDCCB']}
      clouds={
        <>
          <Cloud x={296} y={98} color="#F9DCE6" />
          <Cloud x={86} y={132} size={0.65} color="#F6D3E0" />
        </>
      }
    >
      <Circle cx={118} cy={214} r={46} fill="#FFF0D6" />
      <Peak x={26} y={232} left={150} right={150} lit="#C79AD2" shade="#B184C4" />
      <Peak
        x={268}
        y={156}
        left={170}
        right={190}
        lit="#A97CC6"
        shade="#8661B0"
        snow={['#FFF7F3', '#E9CBE4']}
      />
      <Path d="M-600 322 Q60 288 200 314 T1000 296 V480 H-600 Z" fill="#7E5CAE" />
      <Pine x={34} y={330} size={0.9} lit="#5D438F" shade="#483377" />
      <Pine x={72} y={322} size={0.65} lit="#5D438F" shade="#483377" />
      <Pine x={368} y={330} size={1.05} lit="#5D438F" shade="#483377" />
      <Path d="M-600 372 Q100 334 220 350 T1000 346 V480 H-600 Z" fill="#4A357D" />
      <Crate x={104} y={390} full={0.6} color="#8B62F0" />
      <Crate x={200} y={394} full={0.28} color="#F0925E" />
      <Crate x={296} y={390} full={1} color="#3E9C8B" />
    </Scene>
  );
}

/** The night falls, and everything is ready. */
export function NightScene({ active }: SceneryProps) {
  return (
    <Scene
      active={active}
      sky={['#1B1645', '#5A4BA6']}
      clouds={<Cloud x={106} y={150} size={0.8} color="#4A3F93" />}
    >
      <Stars />
      <Path d="M312 69 A30 30 0 1 0 333 108 A25 25 0 0 1 312 69 Z" fill="#FFF0CC" />
      <Peak x={86} y={206} left={160} right={150} lit="#453B8C" shade="#382F77" />
      <Peak
        x={300}
        y={176}
        left={180}
        right={180}
        lit="#4F449B"
        shade="#3B327C"
        snow={['#C9C0F2', '#8F84CC']}
      />
      <Path d="M-600 330 Q90 290 210 322 T1000 300 V480 H-600 Z" fill="#2C2461" />
      <Pine x={34} y={352} size={1.2} lit="#221B4F" shade="#18133C" />
      <Pine x={76} y={344} size={0.85} lit="#221B4F" shade="#18133C" />
      <Pine x={374} y={350} size={1.25} lit="#221B4F" shade="#18133C" />
      <Path d="M-600 376 Q80 340 220 356 T1000 352 V480 H-600 Z" fill="#17123A" />
      <Tent x={206} y={384} size={1.25} />
      {/* A lantern, to see what comes. */}
      <Circle cx={330} cy={366} r={30} fill="#FBC765" opacity={0.18} />
      <Rect x={322} y={354} width={16} height={24} rx={4} fill="#FFE2A0" />
      <Path
        d="M320 354 H340 M320 379 H340 M324 353 Q330 338 336 353"
        stroke="#E98B4E"
        strokeWidth={3}
        fill="none"
      />
    </Scene>
  );
}

/** The top, at sunrise. */
export function SummitScene({ active }: SceneryProps) {
  return (
    <Scene
      active={active}
      sky={['#6E5FD0', '#FFD9B8']}
      clouds={
        <>
          <Cloud x={76} y={140} size={0.85} color="#EBDDF5" />
          <Cloud x={336} y={112} size={0.7} color="#DCD0F3" />
        </>
      }
      walker={<Hiker x={204} y={308} size={0.8} />}
    >
      <Circle cx={200} cy={236} r={92} fill="#FFE9C2" opacity={0.45} />
      <Circle cx={200} cy={236} r={56} fill="#FFF4DC" />
      <Peak x={52} y={272} left={130} right={130} lit="#A690D8" shade="#8C76C8" />
      <Peak x={352} y={262} left={130} right={140} lit="#A690D8" shade="#8C76C8" />
      <Cloud x={70} y={352} size={1.3} color="#F7E3E4" />
      <Cloud x={344} y={346} size={1.3} color="#F7E3E4" />
      <Polygon
        points="196,304 128,362 84,376 -40,480 460,480 330,384 292,372 262,322 236,306"
        fill="#5B4EAE"
      />
      <Polygon
        points="236,306 214,338 246,372 224,410 262,480 460,480 330,384 292,372 262,322"
        fill="#41368A"
      />
      <Polygon points="196,304 160,335 184,330 198,346 214,328 236,306" fill="#FBF9FF" />
      <Polygon points="236,306 214,328 228,342 240,330 256,338 262,322" fill="#D3CBF3" />
      <Flag x={246} y={312} />
    </Scene>
  );
}
