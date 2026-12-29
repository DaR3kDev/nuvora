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
  /** `to` is the account that receives a new transfer, and `amount` what it starts with. */
  Transaction: { id: string; type?: string; to?: string; amount?: string };
  Transfer: { id: string };
  Search: undefined;
  RecurringList: undefined;
  Recurring: { id: string };
  Compare: undefined;
  /** How the last month that ended went. */
  MonthSummary: undefined;
  Account: { id: string };
  AccountDetail: { id: string };
  Debts: undefined;
  Debt: { id: string };
  DebtEditor: { id: string; kind?: string };
  DebtPayment: { id: string; debtId: string };
  Budgets: undefined;
  Budget: { id: string };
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
  /** The day each month starts on. */
  MonthStart: undefined;
  RecoveryCode: undefined;
  Devices: undefined;
  Personalize: undefined;
  Reminders: undefined;
  ExportData: undefined;
  ImportData: undefined;
  DeleteAccount: undefined;
  Security: undefined;
  Widgets: undefined;
  Update: undefined;
  Welcome: undefined;
  /** `view` is "new" to register. */
  SignIn: { view?: string } | undefined;
  KeepCode: undefined;
};

/** The ones with cards or columns, which use the whole window. */
const wideScreens = [
  'AccountDetail',
  'Budgets',
  'Categories',
  'Compare',
  'Pocket',
  'Profile',
  'Salary',
] satisfies (keyof RootParams)[];

export const isWideScreen = (name: string) => (wideScreens as string[]).includes(name);

export type AppNavigation = NavigationProp<RootParams>;

export type ScreenProps<Name extends keyof RootParams> = NativeStackScreenProps<RootParams, Name>;

/** To open screens from any component. Checks the name and the params of each one. */
export const useAppNavigation = () => useNavigation<AppNavigation>();

/** The id of an address, or `null` for the form of something new. */
export const savedId = (id: string) => (id === 'new' ? null : id);
