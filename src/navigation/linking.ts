import type { LinkingOptions } from '@react-navigation/native';
import { createURL } from 'expo-linking';
import { Linking } from 'react-native';

import type { RootParams } from '~/shared/navigation';
import { onNoticeOpened, takeOpenedPath } from '~/shared/notifications';

const SCHEME = 'nuvora://';
/** Some phones never answer which address opened the app. */
const LONGEST_WAIT = 150;

/** The address of each screen, for the browser and for the Android widgets (`nuvora://…`). */
export const linking: LinkingOptions<RootParams> = {
  // Expo Go does not know "nuvora://": it opens the app with an address of its own.
  prefixes: [SCHEME, createURL('/')],
  // The browser has its own address, and does not use these two.
  getInitialURL() {
    const path = takeOpenedPath();
    if (path !== null) return SCHEME + path;
    return Promise.race([
      Linking.getInitialURL(),
      new Promise<null>((resolve) => setTimeout(resolve, LONGEST_WAIT, null)),
    ]);
  },
  subscribe(open) {
    const links = Linking.addEventListener('url', ({ url }) => open(url));
    const stop = onNoticeOpened((path) => open(SCHEME + path));
    return () => {
      links.remove();
      stop();
    };
  },
  config: {
    // Keeps the tabs underneath when a screen is opened directly by its address.
    initialRouteName: 'Tabs',
    screens: {
      Tabs: {
        path: '',
        screens: {
          Dashboard: '',
          Transactions: 'transactions',
          Pockets: 'pockets',
          Accounts: 'accounts',
        },
      },
      Transaction: 'transaction/:id',
      Transfer: 'transfer/:id',
      Search: 'search',
      RecurringList: 'recurring',
      Recurring: 'recurring/:id',
      Compare: 'compare',
      MonthSummary: 'month-summary',
      Account: 'account/:id',
      AccountDetail: 'accounts/:id',
      Debts: 'debts',
      Debt: 'debt/:id',
      DebtEditor: 'debt/edit/:id',
      DebtPayment: 'debt/:debtId/payment/:id',
      Budgets: 'budgets',
      Budget: 'budget/:id',
      Categories: 'categories',
      Category: 'category/:id',
      Pocket: 'pocket/:id',
      PocketEditor: 'pocket/edit/:id',
      PocketMove: 'pocket/move/:id',
      Salary: 'salary',
      SalaryEditor: 'salary/edit',
      Help: 'help',
      Profile: 'profile',
      ProfileEditor: 'profile/edit',
      Password: 'profile/password',
      MonthStart: 'profile/month',
      RecoveryCode: 'profile/recovery-code',
      Devices: 'profile/devices',
      Personalize: 'personalize',
      Reminders: 'reminders',
      ExportData: 'profile/export',
      ImportData: 'profile/import',
      DeleteAccount: 'profile/delete',
      Security: 'security',
      Widgets: 'widgets',
      Update: 'update',
      Welcome: 'welcome',
      SignIn: 'sign-in',
      KeepCode: 'keep-code',
    },
  },
};
