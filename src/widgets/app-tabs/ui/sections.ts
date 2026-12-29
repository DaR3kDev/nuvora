import IconCreditCard from '@tabler/icons-react-native/IconCreditCard';
import IconCreditCardFilled from '@tabler/icons-react-native/IconCreditCardFilled';
import IconHome from '@tabler/icons-react-native/IconHome';
import IconHomeFilled from '@tabler/icons-react-native/IconHomeFilled';
import IconPig from '@tabler/icons-react-native/IconPig';
import IconPigFilled from '@tabler/icons-react-native/IconPigFilled';
import IconReceipt from '@tabler/icons-react-native/IconReceipt';
import IconReceiptFilled from '@tabler/icons-react-native/IconReceiptFilled';

import type { TabParams } from '~/shared/navigation';
import type { IconComponent } from '~/shared/ui';

type SectionLook = { label: string; icon: IconComponent; active: IconComponent };

/** What goes behind the open one: the accent, almost see-through. */
export const openTint = (accent: string) => `${accent}26`;

/** The four sections of the app, as they show at the end of the screen or at its side. */
export const sections: Record<keyof TabParams, SectionLook> = {
  Dashboard: { label: 'Inicio', icon: IconHome, active: IconHomeFilled },
  Transactions: { label: 'Movimientos', icon: IconReceipt, active: IconReceiptFilled },
  Pockets: { label: 'Cajitas', icon: IconPig, active: IconPigFilled },
  Accounts: { label: 'Cuentas', icon: IconCreditCard, active: IconCreditCardFilled },
};
