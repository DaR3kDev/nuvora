import { Image } from 'react-native';

import { type LogoLook, usePreferences } from '../../preferences';

const drawings: Record<LogoLook, number> = {
  rabbit: require('@/assets/images/logo.png'),
  fox: require('@/assets/images/avatars/fox.png'),
  owl: require('@/assets/images/avatars/owl.png'),
  mountain: require('@/assets/images/avatars/mountain.png'),
  sunset: require('@/assets/images/avatars/sunset.png'),
  forest: require('@/assets/images/avatars/forest.png'),
  balloon: require('@/assets/images/avatars/balloon.png'),
  plant: require('@/assets/images/avatars/plant.png'),
};

type Props = {
  size?: number;
  /** To show one that is not chosen. */
  look?: LogoLook;
};

/** Nuvora's mark, as the person chose to see it. */
export function Logo({ size = 32, look }: Props) {
  const chosen = usePreferences((preferences) => preferences.logo);
  return (
    <Image
      source={drawings[look ?? chosen]}
      accessibilityLabel="Nuvora"
      style={{ width: size, height: size, borderRadius: size * 0.28 }}
    />
  );
}
