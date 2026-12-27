import IconBriefcase from '@tabler/icons-react-native/IconBriefcase';
import IconBus from '@tabler/icons-react-native/IconBus';
import IconDeviceGamepad2 from '@tabler/icons-react-native/IconDeviceGamepad2';
import IconFirstAidKit from '@tabler/icons-react-native/IconFirstAidKit';
import IconGift from '@tabler/icons-react-native/IconGift';
import IconHome from '@tabler/icons-react-native/IconHome';
import IconPigMoney from '@tabler/icons-react-native/IconPigMoney';
import IconReceipt from '@tabler/icons-react-native/IconReceipt';
import IconSchool from '@tabler/icons-react-native/IconSchool';
import IconShoppingCart from '@tabler/icons-react-native/IconShoppingCart';
import IconTag from '@tabler/icons-react-native/IconTag';
import IconToolsKitchen2 from '@tabler/icons-react-native/IconToolsKitchen2';
import type { ThemeColor } from '~/shared/theme';
import { Icon, type IconComponent } from '~/shared/ui';

import type { CategoryIcon } from '../model/category';

const symbols: Record<CategoryIcon, IconComponent> = {
  work: IconBriefcase,
  savings: IconPigMoney,
  gift: IconGift,
  cart: IconShoppingCart,
  food: IconToolsKitchen2,
  transport: IconBus,
  home: IconHome,
  bills: IconReceipt,
  health: IconFirstAidKit,
  education: IconSchool,
  fun: IconDeviceGamepad2,
  other: IconTag,
};

export const categoryIconLabels: Record<CategoryIcon, string> = {
  work: 'Trabajo',
  savings: 'Dinero',
  gift: 'Regalo',
  cart: 'Compras',
  food: 'Comida',
  transport: 'Transporte',
  home: 'Hogar',
  bills: 'Facturas',
  health: 'Salud',
  education: 'Educación',
  fun: 'Ocio',
  other: 'Etiqueta',
};

type Props = { icon: CategoryIcon; color?: ThemeColor };

export function CategorySymbol({ icon, color }: Props) {
  return <Icon icon={symbols[icon]} size={22} color={color} />;
}
