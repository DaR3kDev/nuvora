import IconBuildingBank from '@tabler/icons-react-native/IconBuildingBank';
import IconCash from '@tabler/icons-react-native/IconCash';
import IconCreditCard from '@tabler/icons-react-native/IconCreditCard';
import IconPigMoney from '@tabler/icons-react-native/IconPigMoney';

import { Icon, type IconComponent } from '~/shared/ui';

import type { AccountType } from '../model/account';

const symbols: Record<AccountType, IconComponent> = {
  cash: IconCash,
  bank: IconBuildingBank,
  savings: IconPigMoney,
  card: IconCreditCard,
};

export function AccountSymbol({ type }: { type: AccountType }) {
  return <Icon icon={symbols[type]} size={22} color="textSecondary" />;
}
