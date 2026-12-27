import IconBallFootball from '@tabler/icons-react-native/IconBallFootball';
import IconBike from '@tabler/icons-react-native/IconBike';
import IconCat from '@tabler/icons-react-native/IconCat';
import IconCoffee from '@tabler/icons-react-native/IconCoffee';
import IconDog from '@tabler/icons-react-native/IconDog';
import IconMountain from '@tabler/icons-react-native/IconMountain';
import IconMusic from '@tabler/icons-react-native/IconMusic';
import IconPlant2 from '@tabler/icons-react-native/IconPlant2';
import IconRocket from '@tabler/icons-react-native/IconRocket';
import IconStar from '@tabler/icons-react-native/IconStar';
import { Text, View } from 'react-native';

import { useTheme } from '~/shared/theme';
import { Icon, type IconComponent } from '~/shared/ui';

import { type AvatarSymbol, toSymbol } from '../model/avatar';

export const avatarOptions: Record<AvatarSymbol, { label: string; icon: IconComponent }> = {
  cat: { label: 'Gato', icon: IconCat },
  dog: { label: 'Perro', icon: IconDog },
  plant: { label: 'Planta', icon: IconPlant2 },
  mountain: { label: 'Montaña', icon: IconMountain },
  rocket: { label: 'Cohete', icon: IconRocket },
  bike: { label: 'Bicicleta', icon: IconBike },
  ball: { label: 'Balón', icon: IconBallFootball },
  music: { label: 'Música', icon: IconMusic },
  coffee: { label: 'Café', icon: IconCoffee },
  star: { label: 'Estrella', icon: IconStar },
};

type Props = { name: string; image?: string | null; size: number };

/** The drawing the user chose or, without one, the initial of their name. */
export function Avatar({ name, image, size }: Props) {
  const theme = useTheme();
  const symbol = toSymbol(image);
  return (
    <View
      className="items-center justify-center rounded-full bg-primary"
      style={{ width: size, height: size }}
    >
      {symbol ? (
        <Icon icon={avatarOptions[symbol].icon} size={size * 0.58} color="onAccent" />
      ) : (
        <Text
          allowFontScaling={false}
          style={{ color: theme.onAccent, fontSize: size * 0.44, fontWeight: '500' }}
        >
          {([...name.trim()][0] ?? '').toUpperCase()}
        </Text>
      )}
    </View>
  );
}
