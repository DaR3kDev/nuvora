import { AccountEditorPage } from '~/pages/accounts';
import { BudgetEditorPage } from '~/pages/budgets';
import { CategoryEditorPage } from '~/pages/categories';
import { DebtEditorPage, PaymentEditorPage } from '~/pages/debts';
import { PocketEditorPage, PocketMovePage } from '~/pages/pockets';
import {
  DeleteAccountPage,
  MonthStartPage,
  PasswordPage,
  ProfileEditorPage,
} from '~/pages/profile';
import { RecoveryCodePage } from '~/pages/recovery-code';
import { RecurringEditorPage } from '~/pages/recurring';
import { SalaryEditorPage } from '~/pages/salary';
import { TransactionEditorPage, TransferEditorPage } from '~/pages/transactions';

import { byId, Stack, type WithId } from './stack';

const titled = (newTitle: string, editTitle: string) => (props: { route: WithId }) => ({
  title: props.route.params.id === 'new' ? newTitle : editTitle,
});

const moveTitles: Record<string, string> = { withdrawal: 'Retirar', transfer: 'Trasladar' };

/** The ones to write something: they come up from below. */
export const editorScreens = (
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
      name="DebtEditor"
      getComponent={() => DebtEditorPage}
      getId={byId}
      options={titled('Nueva deuda', 'Editar deuda')}
    />
    <Stack.Screen
      name="DebtPayment"
      getComponent={() => PaymentEditorPage}
      getId={byId}
      options={titled('Nuevo abono', 'Editar abono')}
    />
    <Stack.Screen
      name="Budget"
      getComponent={() => BudgetEditorPage}
      getId={byId}
      options={titled('Nuevo presupuesto', 'Editar presupuesto')}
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
      name="MonthStart"
      getComponent={() => MonthStartPage}
      options={{ title: 'Inicio del mes' }}
    />
    <Stack.Screen
      name="RecoveryCode"
      getComponent={() => RecoveryCodePage}
      options={{ title: 'Código de recuperación' }}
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
);
