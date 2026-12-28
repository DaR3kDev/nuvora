import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useSession } from '~/entities/session';
import { AccountEditorPage } from '~/pages/accounts';
import { CategoriesPage, CategoryEditorPage } from '~/pages/categories';
import { ComparePage } from '~/pages/compare';
import { HelpPage } from '~/pages/help';
import { PersonalizePage } from '~/pages/personalize';
import { PocketEditorPage, PocketMovePage, PocketPage } from '~/pages/pockets';
import {
  DeleteAccountPage,
  ExportPage,
  PasswordPage,
  ProfileEditorPage,
  ProfilePage,
} from '~/pages/profile';
import { RecurringEditorPage, RecurringListPage } from '~/pages/recurring';
import { RemindersPage } from '~/pages/reminders';
import { SalaryEditorPage, SalaryPage } from '~/pages/salary';
import { SecurityPage } from '~/pages/security';
import { SignInPage } from '~/pages/sign-in';
import { SearchPage, TransactionEditorPage, TransferEditorPage } from '~/pages/transactions';
import { WidgetsPage } from '~/pages/widgets';
import type { RootParams } from '~/shared/navigation';
import { useTheme } from '~/shared/theme';

import { Tabs } from './tabs';

const Stack = createNativeStackNavigator<RootParams>();

type WithId = { params: { id: string } };

const titled = (newTitle: string, editTitle: string) => (props: { route: WithId }) => ({
  title: props.route.params.id === 'new' ? newTitle : editTitle,
});

// A link to another record opens its own screen. Otherwise it would replace the one being edited.
const byId = ({ params }: WithId) => params.id;

const moveTitles: Record<string, string> = { withdrawal: 'Retirar', transfer: 'Trasladar' };

/**
 * All the screens, apart from the tabs. With `getComponent` and the inline requires of Metro, the
 * code of each one runs the first time it opens and not when the app starts.
 */
export function RootStack() {
  const theme = useTheme();
  const { user } = useSession();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerTitleStyle: { fontSize: 18, fontWeight: '500' },
        headerStyle: { backgroundColor: theme.background },
        freezeOnBlur: true,
        // Drawn by the system. On iOS it is the usual one.
        animation: 'slide_from_right',
      }}
    >
      {user ? (
        <>
          <Stack.Screen
            name="Tabs"
            component={Tabs}
            options={{ headerShown: false, title: 'Nuvora', animation: 'fade' }}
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
          <Stack.Screen
            name="Profile"
            getComponent={() => ProfilePage}
            options={{ title: 'Perfil' }}
          />
          <Stack.Screen
            name="Help"
            getComponent={() => HelpPage}
            options={{ title: 'Cómo funciona' }}
          />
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
            name="Widgets"
            getComponent={() => WidgetsPage}
            options={{ title: 'Widgets' }}
          />
          <Stack.Screen
            name="Search"
            getComponent={() => SearchPage}
            options={{ title: 'Buscar' }}
          />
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
            name="Reminders"
            getComponent={() => RemindersPage}
            options={{ title: 'Recordatorios' }}
          />
          <Stack.Screen
            name="ExportData"
            getComponent={() => ExportPage}
            options={{ title: 'Descargar datos' }}
          />
          <Stack.Group screenOptions={{ presentation: 'modal', animation: 'slide_from_bottom' }}>
            <Stack.Screen
              name="Transaction"
              getComponent={() => TransactionEditorPage}
              getId={byId}
              options={titled('Nuevo movimiento', 'Editar movimiento')}
            />
            <Stack.Screen
              name="Account"
              getComponent={() => AccountEditorPage}
              getId={byId}
              options={titled('Nueva cuenta', 'Editar cuenta')}
            />
            <Stack.Screen
              name="Category"
              getComponent={() => CategoryEditorPage}
              getId={byId}
              options={titled('Nueva categoría', 'Editar categoría')}
            />
            <Stack.Screen
              name="PocketEditor"
              getComponent={() => PocketEditorPage}
              getId={byId}
              options={titled('Nueva cajita', 'Editar cajita')}
            />
            <Stack.Screen
              name="PocketMove"
              getComponent={() => PocketMovePage}
              getId={byId}
              options={({ route }) => ({ title: moveTitles[route.params.type ?? ''] ?? 'Aportar' })}
            />
            <Stack.Screen
              name="SalaryEditor"
              getComponent={() => SalaryEditorPage}
              options={{ title: 'Repartir el salario' }}
            />
            <Stack.Screen
              name="ProfileEditor"
              getComponent={() => ProfileEditorPage}
              options={{ title: 'Editar perfil' }}
            />
            <Stack.Screen
              name="Password"
              getComponent={() => PasswordPage}
              options={{ title: 'Cambiar contraseña' }}
            />
            <Stack.Screen
              name="Transfer"
              getComponent={() => TransferEditorPage}
              getId={byId}
              options={{ title: 'Editar transferencia' }}
            />
            <Stack.Screen
              name="Recurring"
              getComponent={() => RecurringEditorPage}
              getId={byId}
              options={titled('Nueva repetición', 'Editar repetición')}
            />
            <Stack.Screen
              name="DeleteAccount"
              getComponent={() => DeleteAccountPage}
              options={{ title: 'Eliminar cuenta' }}
            />
          </Stack.Group>
        </>
      ) : (
        <Stack.Screen
          name="SignIn"
          getComponent={() => SignInPage}
          options={{ headerShown: false, title: 'Entrar', animation: 'fade' }}
        />
      )}
    </Stack.Navigator>
  );
}
