package com.dar3kdev.nuvora

import com.dar3kdev.nuvora.widgets.NuvoraReceiver

// Android finds the widgets that are already on a phone by these names, which are the ones of the app
// before version 3: do not rename or move them.
class NuvoraBalanceProvider : NuvoraReceiver()
class NuvoraPaymentsProvider : NuvoraReceiver()
class NuvoraSalaryProvider : NuvoraReceiver()
class NuvoraExpensesProvider : NuvoraReceiver()
class NuvoraGoalsProvider : NuvoraReceiver()
class NuvoraFavoritesProvider : NuvoraReceiver()
class NuvoraActionsProvider : NuvoraReceiver()
