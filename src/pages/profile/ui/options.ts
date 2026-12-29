import IconAppWindow from '@tabler/icons-react-native/IconAppWindow';
import IconBell from '@tabler/icons-react-native/IconBell';
import IconCalendar from '@tabler/icons-react-native/IconCalendar';
import IconChartBar from '@tabler/icons-react-native/IconChartBar';
import IconChartPie from '@tabler/icons-react-native/IconChartPie';
import IconDeviceMobileDown from '@tabler/icons-react-native/IconDeviceMobileDown';
import IconDevices from '@tabler/icons-react-native/IconDevices';
import IconDownload from '@tabler/icons-react-native/IconDownload';
import IconFileImport from '@tabler/icons-react-native/IconFileImport';
import IconHeartHandshake from '@tabler/icons-react-native/IconHeartHandshake';
import IconHelpCircle from '@tabler/icons-react-native/IconHelpCircle';
import IconKey from '@tabler/icons-react-native/IconKey';
import IconLifebuoy from '@tabler/icons-react-native/IconLifebuoy';
import IconLock from '@tabler/icons-react-native/IconLock';
import IconPalette from '@tabler/icons-react-native/IconPalette';
import IconRepeat from '@tabler/icons-react-native/IconRepeat';
import IconReportMoney from '@tabler/icons-react-native/IconReportMoney';
import IconTags from '@tabler/icons-react-native/IconTags';
import IconTarget from '@tabler/icons-react-native/IconTarget';
import IconTrash from '@tabler/icons-react-native/IconTrash';

import { canLock } from '~/entities/app-lock';
import { canUpdate } from '~/entities/app-update';
import { hasHomeWidgets } from '~/entities/home-widgets';
import { canRemind } from '~/entities/reminders';
import type { RootParams } from '~/shared/navigation';
import type { IconComponent } from '~/shared/ui';

/** The screens that open without anything else, except the ones that show by themselves. */
type PlainScreen = Exclude<
  {
    [Name in keyof RootParams]: undefined extends RootParams[Name] ? Name : never;
  }[keyof RootParams],
  'Tabs' | 'SignIn' | 'KeepCode'
>;

type Option = {
  icon: IconComponent;
  title: string;
  screen: PlainScreen;
  /** For what this device may not have. */
  shown?: boolean;
};

/** What can be reached from the profile, in the order it shows. */
export const optionGroups: { title: string; items: Option[] }[] = [
  {
    title: 'Tu Nuvora',
    items: [
      { icon: IconHelpCircle, title: 'Cómo funciona', screen: 'Help' },
      { icon: IconPalette, title: 'Personalizar', screen: 'Personalize' },
      { icon: IconBell, title: 'Recordatorios', screen: 'Reminders', shown: canRemind },
      { icon: IconAppWindow, title: 'Widgets', screen: 'Widgets', shown: hasHomeWidgets },
      {
        icon: IconDeviceMobileDown,
        title: 'Actualizar Nuvora',
        screen: 'Update',
        shown: canUpdate,
      },
    ],
  },
  {
    title: 'Tu dinero',
    items: [
      { icon: IconCalendar, title: 'Inicio del mes', screen: 'MonthStart' },
      { icon: IconChartPie, title: 'Reparto del salario', screen: 'Salary' },
      { icon: IconTarget, title: 'Presupuestos', screen: 'Budgets' },
      { icon: IconHeartHandshake, title: 'Deudas y préstamos', screen: 'Debts' },
      { icon: IconRepeat, title: 'Movimientos que se repiten', screen: 'RecurringList' },
      { icon: IconTags, title: 'Categorías', screen: 'Categories' },
      { icon: IconReportMoney, title: 'Resumen del mes', screen: 'MonthSummary' },
      { icon: IconChartBar, title: 'Comparar meses', screen: 'Compare' },
    ],
  },
  {
    title: 'Seguridad y datos',
    items: [
      { icon: IconLock, title: 'Bloqueo de la app', screen: 'Security', shown: canLock },
      { icon: IconKey, title: 'Contraseña', screen: 'Password' },
      { icon: IconLifebuoy, title: 'Código de recuperación', screen: 'RecoveryCode' },
      { icon: IconDevices, title: 'Dispositivos', screen: 'Devices' },
      { icon: IconFileImport, title: 'Importar movimientos', screen: 'ImportData' },
      { icon: IconDownload, title: 'Descargar datos', screen: 'ExportData' },
      { icon: IconTrash, title: 'Eliminar cuenta', screen: 'DeleteAccount' },
    ],
  },
];
