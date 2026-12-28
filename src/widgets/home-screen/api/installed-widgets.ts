import { createWidget } from 'expo-widgets';

// Relative imports only: the build also reads this file by itself, without the `~` alias, to draw
// the widgets before the app is opened for the first time.
import { signedOut } from '../model/content';
import { contentLayout } from '../ui/content-layout';
import { quickActionsLayout } from '../ui/quick-actions-layout';

/** The names match the ones in app.json. */
export const installedWidgets = {
  balance: createWidget('NuvoraBalance', contentLayout, signedOut('balance')),
  payments: createWidget('NuvoraPayments', contentLayout, signedOut('payments')),
  expenses: createWidget('NuvoraExpenses', contentLayout, signedOut('expenses')),
  salary: createWidget('NuvoraSalary', contentLayout, signedOut('salary')),
  goals: createWidget('NuvoraGoals', contentLayout, signedOut('goals')),
  favorites: createWidget('NuvoraFavorites', contentLayout, signedOut('favorites')),
  actions: createWidget('NuvoraActions', quickActionsLayout, {}),
};
