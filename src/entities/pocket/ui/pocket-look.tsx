import IconBabyCarriage from '@tabler/icons-react-native/IconBabyCarriage';
import IconBallFootball from '@tabler/icons-react-native/IconBallFootball';
import IconBarbell from '@tabler/icons-react-native/IconBarbell';
import IconBeach from '@tabler/icons-react-native/IconBeach';
import IconBike from '@tabler/icons-react-native/IconBike';
import IconBook from '@tabler/icons-react-native/IconBook';
import IconBriefcase from '@tabler/icons-react-native/IconBriefcase';
import IconBuildingStore from '@tabler/icons-react-native/IconBuildingStore';
import IconCake from '@tabler/icons-react-native/IconCake';
import IconCamera from '@tabler/icons-react-native/IconCamera';
import IconCar from '@tabler/icons-react-native/IconCar';
import IconCoins from '@tabler/icons-react-native/IconCoins';
import IconConfetti from '@tabler/icons-react-native/IconConfetti';
import IconCreditCard from '@tabler/icons-react-native/IconCreditCard';
import IconDental from '@tabler/icons-react-native/IconDental';
import IconDeviceGamepad2 from '@tabler/icons-react-native/IconDeviceGamepad2';
import IconDeviceLaptop from '@tabler/icons-react-native/IconDeviceLaptop';
import IconDeviceMobile from '@tabler/icons-react-native/IconDeviceMobile';
import IconDeviceTv from '@tabler/icons-react-native/IconDeviceTv';
import IconDiamond from '@tabler/icons-react-native/IconDiamond';
import IconEyeglass from '@tabler/icons-react-native/IconEyeglass';
import IconFirstAidKit from '@tabler/icons-react-native/IconFirstAidKit';
import IconGift from '@tabler/icons-react-native/IconGift';
import IconHeart from '@tabler/icons-react-native/IconHeart';
import IconHeartHandshake from '@tabler/icons-react-native/IconHeartHandshake';
import IconHome from '@tabler/icons-react-native/IconHome';
import IconKey from '@tabler/icons-react-native/IconKey';
import IconMotorbike from '@tabler/icons-react-native/IconMotorbike';
import IconMountain from '@tabler/icons-react-native/IconMountain';
import IconMusic from '@tabler/icons-react-native/IconMusic';
import IconPaw from '@tabler/icons-react-native/IconPaw';
import IconPig from '@tabler/icons-react-native/IconPig';
import IconPlane from '@tabler/icons-react-native/IconPlane';
import IconPlant from '@tabler/icons-react-native/IconPlant';
import IconReceiptTax from '@tabler/icons-react-native/IconReceiptTax';
import IconRocket from '@tabler/icons-react-native/IconRocket';
import IconSchool from '@tabler/icons-react-native/IconSchool';
import IconShield from '@tabler/icons-react-native/IconShield';
import IconShirt from '@tabler/icons-react-native/IconShirt';
import IconSofa from '@tabler/icons-react-native/IconSofa';
import IconTent from '@tabler/icons-react-native/IconTent';
import IconTools from '@tabler/icons-react-native/IconTools';
import IconTrendingUp from '@tabler/icons-react-native/IconTrendingUp';
import IconTrophy from '@tabler/icons-react-native/IconTrophy';
import IconUmbrella from '@tabler/icons-react-native/IconUmbrella';
import IconUsers from '@tabler/icons-react-native/IconUsers';
import IconWorld from '@tabler/icons-react-native/IconWorld';

import { usePocketLook } from '~/shared/preferences';
import { accentColors, useColorScheme, useTheme } from '~/shared/theme';
import type { IconComponent } from '~/shared/ui';

/** What a pocket can be marked with. The keys are saved: do not rename them. */
export const pocketIcons: Record<string, { label: string; icon: () => IconComponent }> = {
  pig: { label: 'Alcancía', icon: () => IconPig },
  plane: { label: 'Avión', icon: () => IconPlane },
  beach: { label: 'Playa', icon: () => IconBeach },
  home: { label: 'Casa', icon: () => IconHome },
  car: { label: 'Carro', icon: () => IconCar },
  bike: { label: 'Bicicleta', icon: () => IconBike },
  laptop: { label: 'Computador', icon: () => IconDeviceLaptop },
  phone: { label: 'Celular', icon: () => IconDeviceMobile },
  school: { label: 'Estudio', icon: () => IconSchool },
  gift: { label: 'Regalo', icon: () => IconGift },
  heart: { label: 'Corazón', icon: () => IconHeart },
  health: { label: 'Salud', icon: () => IconFirstAidKit },
  paw: { label: 'Mascota', icon: () => IconPaw },
  baby: { label: 'Bebé', icon: () => IconBabyCarriage },
  shield: { label: 'Respaldo', icon: () => IconShield },
  motorbike: { label: 'Moto', icon: () => IconMotorbike },
  sofa: { label: 'Muebles', icon: () => IconSofa },
  tools: { label: 'Arreglos', icon: () => IconTools },
  key: { label: 'Arriendo', icon: () => IconKey },
  tv: { label: 'Televisor', icon: () => IconDeviceTv },
  games: { label: 'Videojuegos', icon: () => IconDeviceGamepad2 },
  camera: { label: 'Cámara', icon: () => IconCamera },
  music: { label: 'Música', icon: () => IconMusic },
  book: { label: 'Libros', icon: () => IconBook },
  shirt: { label: 'Ropa', icon: () => IconShirt },
  ring: { label: 'Joya', icon: () => IconDiamond },
  cake: { label: 'Cumpleaños', icon: () => IconCake },
  party: { label: 'Fiesta', icon: () => IconConfetti },
  users: { label: 'Familia', icon: () => IconUsers },
  dental: { label: 'Odontología', icon: () => IconDental },
  glasses: { label: 'Gafas', icon: () => IconEyeglass },
  gym: { label: 'Gimnasio', icon: () => IconBarbell },
  ball: { label: 'Deporte', icon: () => IconBallFootball },
  mountain: { label: 'Montaña', icon: () => IconMountain },
  tent: { label: 'Campamento', icon: () => IconTent },
  world: { label: 'Viaje largo', icon: () => IconWorld },
  briefcase: { label: 'Trabajo', icon: () => IconBriefcase },
  store: { label: 'Negocio', icon: () => IconBuildingStore },
  rocket: { label: 'Proyecto', icon: () => IconRocket },
  trophy: { label: 'Logro', icon: () => IconTrophy },
  plant: { label: 'Plantas', icon: () => IconPlant },
  umbrella: { label: 'Seguro', icon: () => IconUmbrella },
  taxes: { label: 'Impuestos', icon: () => IconReceiptTax },
  card: { label: 'Tarjeta', icon: () => IconCreditCard },
  coins: { label: 'Monedas', icon: () => IconCoins },
  investments: { label: 'Inversión', icon: () => IconTrendingUp },
  donations: { label: 'Donación', icon: () => IconHeartHandshake },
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
    icon: icon ? pocketIcons[icon]?.icon() : undefined,
  };
}
