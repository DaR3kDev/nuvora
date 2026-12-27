import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AccountsPage } from '~/pages/accounts';
import { DashboardPage } from '~/pages/dashboard';
import { PocketsPage } from '~/pages/pockets';
import { TransactionsPage } from '~/pages/transactions';
import type { TabParams } from '~/shared/navigation';
import { FadeInTab } from '~/shared/ui';
import { AppTabBar } from '~/widgets/app-tabs';

const Tab = createBottomTabNavigator<TabParams>();

export function Tabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <AppTabBar {...props} />}
      screenLayout={({ children }) => <FadeInTab>{children}</FadeInTab>}
      // A hidden tab stops drawing until it is seen again.
      screenOptions={{ headerShown: false, freezeOnBlur: true }}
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
