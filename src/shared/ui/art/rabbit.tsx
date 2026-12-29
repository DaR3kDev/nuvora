import { Image } from 'react-native';

import { type Face, faces } from '../../notifications';

/** The same one that signs the notices. Only a drawing: the text next to it says what it means. */
export function RabbitFace({ face, size = 56 }: { face: Face; size?: number }) {
  return (
    <Image
      source={faces[face]}
      accessible={false}
      aria-hidden
      style={{ width: size, height: size, borderRadius: size * 0.28 }}
    />
  );
}
