import type { LinkingOptions } from '@react-navigation/native';
import { createURL } from 'expo-linking';

import type { RootParams } from '~/shared/navigation';

/** The address of each screen, for the browser and for the Android widgets (`nuvora://…`). */
export const linking: LinkingOptions<RootParams> = {
  // Expo Go does not know "nuvora://": it opens the app with an address of its own.
  prefixes: ['nuvora://', createURL('/')],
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
      Account: 'account/:id',
      Categories: 'categories',
      Category: 'category/:id',
      Pocket: 'pocket/:id',
      PocketEditor: 'pocket/edit/:id',
      PocketMove: 'pocket/move/:id',
      Salary: 'salary',
      SalaryEditor: 'salary/edit',
      Profile: 'profile',
      ProfileEditor: 'profile/edit',
      Password: 'profile/password',
      Personalize: 'personalize',
      Security: 'security',
      Widgets: 'widgets',
      SignIn: 'sign-in',
    },
  },
};
