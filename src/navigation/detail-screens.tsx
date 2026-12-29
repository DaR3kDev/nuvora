import { AccountPage } from '~/pages/accounts';
import { BudgetsPage } from '~/pages/budgets';
import { CategoriesPage } from '~/pages/categories';
import { ComparePage } from '~/pages/compare';
import { DebtPage, DebtsPage } from '~/pages/debts';
import { HelpPage } from '~/pages/help';
import { MonthSummaryPage } from '~/pages/month-summary';
import { PersonalizePage } from '~/pages/personalize';
import { PocketPage } from '~/pages/pockets';
import { ExportPage, ImportPage, ProfilePage } from '~/pages/profile';
import { RecurringListPage } from '~/pages/recurring';
import { RemindersPage } from '~/pages/reminders';
import { SalaryPage } from '~/pages/salary';
import { DevicesPage, SecurityPage } from '~/pages/security';
import { SearchPage } from '~/pages/transactions';
import { UpdatePage } from '~/pages/update';
import { WelcomePage } from '~/pages/welcome';
import { WidgetsPage } from '~/pages/widgets';

import { byId, Stack } from './stack';

// With `getComponent` and the inline requires of Metro, the code of each screen runs the first time
// it opens and not when the app starts.

export const welcomeScreen = (
  <Stack.Screen
    name="Welcome"
    getComponent={() => WelcomePage}
    options={{ headerShown: false, title: 'Te damos la bienvenida', animation: 'fade' }}
  />
);

/** The ones to look at something. */
export const detailScreens = (
  <>
    <Stack.Screen
      name="AccountDetail"
      getComponent={() => AccountPage}
      getId={byId}
      options={{ title: 'Cuenta' }}
    />
    <Stack.Screen
      name="Debts"
      getComponent={() => DebtsPage}
      options={{ title: 'Deudas y préstamos' }}
    />
    <Stack.Screen
      name="Debt"
      getComponent={() => DebtPage}
      getId={byId}
      options={{ title: 'Deuda' }}
    />
    <Stack.Screen
      name="Budgets"
      getComponent={() => BudgetsPage}
      options={{ title: 'Presupuestos' }}
    />
    <Stack.Screen
      name="Categories"
      getComponent={() => CategoriesPage}
      options={{ title: 'Categorías' }}
    />
    <Stack.Screen
      name="Pocket"
      getComponent={() => PocketPage}
      getId={byId}
      options={{ title: 'Cajita' }}
    />
    <Stack.Screen
      name="Salary"
      getComponent={() => SalaryPage}
      options={{ title: 'Reparto del salario' }}
    />
    <Stack.Screen name="Profile" getComponent={() => ProfilePage} options={{ title: 'Perfil' }} />
    <Stack.Screen name="Help" getComponent={() => HelpPage} options={{ title: 'Cómo funciona' }} />
    {welcomeScreen}
    <Stack.Screen
      name="Personalize"
      getComponent={() => PersonalizePage}
      options={{ title: 'Personalizar' }}
    />
    <Stack.Screen
      name="Security"
      getComponent={() => SecurityPage}
      options={{ title: 'Bloqueo de la app' }}
    />
    <Stack.Screen
      name="Devices"
      getComponent={() => DevicesPage}
      options={{ title: 'Dispositivos' }}
    />
    <Stack.Screen name="Widgets" getComponent={() => WidgetsPage} options={{ title: 'Widgets' }} />
    <Stack.Screen
      name="Update"
      getComponent={() => UpdatePage}
      options={{ title: 'Actualizar Nuvora' }}
    />
    <Stack.Screen name="Search" getComponent={() => SearchPage} options={{ title: 'Buscar' }} />
    <Stack.Screen
      name="RecurringList"
      getComponent={() => RecurringListPage}
      options={{ title: 'Se repiten' }}
    />
    <Stack.Screen
      name="Compare"
      getComponent={() => ComparePage}
      options={{ title: 'Comparar meses' }}
    />
    <Stack.Screen
      name="MonthSummary"
      getComponent={() => MonthSummaryPage}
      options={{ title: 'Resumen del mes' }}
    />
    <Stack.Screen
      name="Reminders"
      getComponent={() => RemindersPage}
      options={{ title: 'Recordatorios' }}
    />
    <Stack.Screen
      name="ExportData"
      getComponent={() => ExportPage}
      options={{ title: 'Descargar datos' }}
    />
    <Stack.Screen
      name="ImportData"
      getComponent={() => ImportPage}
      options={{ title: 'Importar movimientos' }}
    />
  </>
);
