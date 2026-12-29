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
      Transfer: 'transfer/:id',
      Search: 'search',
      RecurringList: 'recurring',
      Recurring: 'recurring/:id',
      Compare: 'compare',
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
