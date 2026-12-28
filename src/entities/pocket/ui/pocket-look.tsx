import IconBabyCarriage from '@tabler/icons-react-native/IconBabyCarriage';
import IconBeach from '@tabler/icons-react-native/IconBeach';
import IconBike from '@tabler/icons-react-native/IconBike';
import IconCar from '@tabler/icons-react-native/IconCar';
import IconDeviceLaptop from '@tabler/icons-react-native/IconDeviceLaptop';
import IconDeviceMobile from '@tabler/icons-react-native/IconDeviceMobile';
import IconFirstAidKit from '@tabler/icons-react-native/IconFirstAidKit';
import IconGift from '@tabler/icons-react-native/IconGift';
import IconHeart from '@tabler/icons-react-native/IconHeart';
import IconHome from '@tabler/icons-react-native/IconHome';
import IconPaw from '@tabler/icons-react-native/IconPaw';
import IconPig from '@tabler/icons-react-native/IconPig';
import IconPlane from '@tabler/icons-react-native/IconPlane';
import IconSchool from '@tabler/icons-react-native/IconSchool';
import IconShield from '@tabler/icons-react-native/IconShield';

import { usePocketLook } from '~/shared/preferences';
import { accentColors, useColorScheme, useTheme } from '~/shared/theme';
import type { IconComponent } from '~/shared/ui';

/** What a pocket can be marked with. The keys are saved: do not rename them. */
export const pocketIcons: Record<string, { label: string; icon: IconComponent }> = {
  pig: { label: 'Alcancía', icon: IconPig },
  plane: { label: 'Avión', icon: IconPlane },
  beach: { label: 'Playa', icon: IconBeach },
  home: { label: 'Casa', icon: IconHome },
  car: { label: 'Carro', icon: IconCar },
  bike: { label: 'Bicicleta', icon: IconBike },
  laptop: { label: 'Computador', icon: IconDeviceLaptop },
  phone: { label: 'Celular', icon: IconDeviceMobile },
  school: { label: 'Estudio', icon: IconSchool },
  gift: { label: 'Regalo', icon: IconGift },
  heart: { label: 'Corazón', icon: IconHeart },
  health: { label: 'Salud', icon: IconFirstAidKit },
  paw: { label: 'Mascota', icon: IconPaw },
  baby: { label: 'Bebé', icon: IconBabyCarriage },
  shield: { label: 'Respaldo', icon: IconShield },
};

/**
 * How to paint a pocket on every screen: with the color chosen for it, or else with `tone` of the
 * accent (see `toneOf`).
 */
export function usePocketPaint(id: string, tone: number) {
  const { color, icon } = usePocketLook(id);
  const scheme = useColorScheme();
  const theme = useTheme();
  return {
    paint: color
      ? { backgroundColor: accentColors[color][scheme].accent, opacity: 1 }
      : { backgroundColor: theme.accent, opacity: tone },
    icon: icon ? pocketIcons[icon]?.icon : undefined,
  };
}
