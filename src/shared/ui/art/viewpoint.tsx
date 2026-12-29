import { Circle, Path } from 'react-native-svg';

import { DriftingCloud, Flock, Hiker, Peak, Rising, Scene, SwayingPine } from './scenery';

/** The mountains in the morning, with the whole way ahead. For the welcome and to sign in. */
export function ViewpointScene({ active = true }: { active?: boolean }) {
  return (
    <Scene
      active={active}
      sky={['#7D76D6', '#D9CFF7']}
      back={
        <Rising x={300} y={120} reach={35}>
          <Circle r={34} fill="#FFF3DC" />
        </Rising>
      }
      front={
        <>
          <DriftingCloud x={110} y={92} color="#EFEAFD" />
          <DriftingCloud x={336} y={148} size={0.6} color="#E6DFFB" />
          <Flock y={110} color="#4A3F93" />
          <SwayingPine x={38} y={398} lit="#4A3F93" shade="#372E75" />
          <SwayingPine x={350} y={392} size={1.15} lit="#4A3F93" shade="#372E75" />
          <SwayingPine x={388} y={410} size={0.85} lit="#41377F" shade="#2F2765" />
          <Hiker x={128} y={396} size={1.25} from={{ x: -190, y: 6 }} />
        </>
      }
    >
      <Peak x={70} y={196} left={150} right={140} lit="#B4ABE6" shade="#9F95DB" />
      <Peak x={352} y={182} left={150} right={160} lit="#B4ABE6" shade="#9F95DB" />
      <Peak
        x={214}
        y={130}
        left={168}
        right={176}
        lit="#8F83D6"
        shade="#6C5FBD"
        snow={['#FBF9FF', '#D3CBF3']}
      />
      <Peak x={26} y={280} left={130} right={150} lit="#6A5DBB" shade="#54489F" />
      <Peak x={392} y={262} left={150} right={120} lit="#6A5DBB" shade="#54489F" />
      <Path d="M-600 366 Q80 322 210 350 T1000 330 V480 H-600 Z" fill="#CFC6F1" />
      <Path
        d="M206 350 Q170 366 214 382 T190 440 H262 Q270 404 238 384 T218 350 Z"
        fill="#EDE8FC"
      />
      <Path d="M-600 420 Q60 372 180 398 T1000 402 V480 H-600 Z" fill="#372E75" />
    </Scene>
  );
}
