import IconArrowsExchange from '@tabler/icons-react-native/IconArrowsExchange';
import IconChartBar from '@tabler/icons-react-native/IconChartBar';
import IconChartPie from '@tabler/icons-react-native/IconChartPie';
import IconHeartHandshake from '@tabler/icons-react-native/IconHeartHandshake';
import IconRepeat from '@tabler/icons-react-native/IconRepeat';
import IconSearch from '@tabler/icons-react-native/IconSearch';
import IconTags from '@tabler/icons-react-native/IconTags';
import IconTarget from '@tabler/icons-react-native/IconTarget';

import type { Shortcut } from '~/shared/preferences';
import type { IconComponent } from '~/shared/ui';

/** What each one is called, the same on the first screen and where they are chosen. */
export const shortcutLooks: Record<Shortcut, { label: string; icon: IconComponent }> = {
  budgets: { label: 'Presupuestos', icon: IconTarget },
  debts: { label: 'Deudas', icon: IconHeartHandshake },
  recurring: { label: 'Se repiten', icon: IconRepeat },
  transfer: { label: 'Transferir', icon: IconArrowsExchange },
  salary: { label: 'Salario', icon: IconChartPie },
  compare: { label: 'Comparar', icon: IconChartBar },
  categories: { label: 'Categorías', icon: IconTags },
  search: { label: 'Buscar', icon: IconSearch },
};
