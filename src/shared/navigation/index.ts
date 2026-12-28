import {
  type NavigationProp,
  type NavigatorScreenParams,
  useNavigation,
} from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type TabParams = {
  Dashboard: undefined;
  Transactions: undefined;
  Pockets: undefined;
  Accounts: undefined;
};

/** Every screen and what it receives. An `id` of "new" opens an empty form. */
export type RootParams = {
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  Transaction: { id: string; type?: string };
  Transfer: { id: string };
  Search: undefined;
  RecurringList: undefined;
  Recurring: { id: string };
  Compare: undefined;
  Account: { id: string };
  Categories: undefined;
  Category: { id: string };
  Pocket: { id: string };
  PocketEditor: { id: string };
  PocketMove: { id: string; type?: string };
  Salary: undefined;
  SalaryEditor: undefined;
  Help: undefined;
  Profile: undefined;
  ProfileEditor: undefined;
  Password: undefined;
  Personalize: undefined;
  Reminders: undefined;
  ExportData: undefined;
  DeleteAccount: undefined;
  Security: undefined;
  Widgets: undefined;
  SignIn: undefined;
};

export type AppNavigation = NavigationProp<RootParams>;

export type ScreenProps<Name extends keyof RootParams> = NativeStackScreenProps<RootParams, Name>;

/** To open screens from any component. Checks the name and the params of each one. */
export const useAppNavigation = () => useNavigation<AppNavigation>();
