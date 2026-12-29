import { Image, Text, View } from 'react-native';

import { useTheme } from '~/shared/theme';

import { type AvatarSymbol, toSymbol } from '../model/avatar';

type Drawing = { label: string; source: number };

export const avatarOptions: Record<AvatarSymbol, Drawing> = {
  rabbit: { label: 'Conejo', source: require('@/assets/images/avatars/rabbit.png') },
  deer: { label: 'Venado', source: require('@/assets/images/avatars/deer.png') },
  cat: { label: 'Gato', source: require('@/assets/images/avatars/cat.png') },
  dog: { label: 'Perro', source: require('@/assets/images/avatars/dog.png') },
  fox: { label: 'Zorro', source: require('@/assets/images/avatars/fox.png') },
  bear: { label: 'Oso de anteojos', source: require('@/assets/images/avatars/bear.png') },
  owl: { label: 'Búho', source: require('@/assets/images/avatars/owl.png') },
  frog: { label: 'Rana', source: require('@/assets/images/avatars/frog.png') },
  penguin: { label: 'Pingüino', source: require('@/assets/images/avatars/penguin.png') },
  mountain: { label: 'Montaña', source: require('@/assets/images/avatars/mountain.png') },
  sunset: { label: 'Atardecer', source: require('@/assets/images/avatars/sunset.png') },
  beach: { label: 'Playa', source: require('@/assets/images/avatars/beach.png') },
  night: { label: 'Noche de campamento', source: require('@/assets/images/avatars/night.png') },
  forest: { label: 'Bosque', source: require('@/assets/images/avatars/forest.png') },
  plant: { label: 'Planta', source: require('@/assets/images/avatars/plant.png') },
  rocket: { label: 'Cohete', source: require('@/assets/images/avatars/rocket.png') },
  bike: { label: 'Bicicleta', source: require('@/assets/images/avatars/bike.png') },
  ball: { label: 'Balón', source: require('@/assets/images/avatars/ball.png') },
  music: { label: 'Música', source: require('@/assets/images/avatars/music.png') },
  coffee: { label: 'Café', source: require('@/assets/images/avatars/coffee.png') },
  star: { label: 'Estrella', source: require('@/assets/images/avatars/star.png') },
  camera: { label: 'Cámara', source: require('@/assets/images/avatars/camera.png') },
  book: { label: 'Libro', source: require('@/assets/images/avatars/book.png') },
  balloon: { label: 'Globo', source: require('@/assets/images/avatars/balloon.png') },
};

/** One of the drawings, in a circle. */
export function AvatarDrawing({ symbol, size }: { symbol: AvatarSymbol; size: number }) {
  return (
    <Image
      source={avatarOptions[symbol].source}
      accessible={false}
      aria-hidden
      style={{ width: size, height: size, borderRadius: size / 2 }}
    />
  );
}

type Props = { name: string; image?: string | null; size: number };

/** The drawing the user chose or, without one, the initial of their name. */
export function Avatar({ name, image, size }: Props) {
  const theme = useTheme();
  const symbol = toSymbol(image);
  if (symbol) return <AvatarDrawing symbol={symbol} size={size} />;
  return (
    <View
      className="items-center justify-center rounded-full bg-primary"
      style={{ width: size, height: size }}
    >
      <Text
        allowFontScaling={false}
        style={{ color: theme.onAccent, fontSize: size * 0.44, fontWeight: '500' }}
      >
        {([...name.trim()][0] ?? '').toUpperCase()}
      </Text>
    </View>
  );
}
