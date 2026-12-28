import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';

import { AccountsPage } from '~/pages/accounts';
import { DashboardPage } from '~/pages/dashboard';
import { PocketsPage } from '~/pages/pockets';
import { TransactionsPage } from '~/pages/transactions';
import type { TabParams } from '~/shared/navigation';
import { usePreferences } from '~/shared/preferences';
import { AppTabBar } from '~/widgets/app-tabs';

const Tab = createMaterialTopTabNavigator<TabParams>();

/** The four sections, side by side: swiping the screen or pressing the bar goes to another one. */
export function Tabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <AppTabBar {...props} />}
      tabBarPosition="bottom"
      // Only read when the app opens. A link to another section still goes to it.
      initialRouteName={usePreferences.getState().startTab}
      screenOptions={{ lazy: true }}
    >
      <Tab.Screen name="Dashboard" component={DashboardPage} options={{ title: 'Nuvora' }} />
      <Tab.Screen
        name="Transactions"
        getComponent={() => TransactionsPage}
        options={{ title: 'Movimientos' }}
      />
      <Tab.Screen name="Pockets" getComponent={() => PocketsPage} options={{ title: 'Cajitas' }} />
      <Tab.Screen
        name="Accounts"
        getComponent={() => AccountsPage}
        options={{ title: 'Cuentas' }}
      />
    </Tab.Navigator>
  );
}
