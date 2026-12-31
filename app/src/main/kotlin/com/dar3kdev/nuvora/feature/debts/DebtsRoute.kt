package com.dar3kdev.nuvora.feature.debts

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.rememberViewModelStoreOwner
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.feature.shared.Asked
import com.dar3kdev.nuvora.feature.shared.Loaded
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen

/** Joins each screen of the debts with its ViewModel, which lasts as long as that screen is open. */
@Composable
fun DebtsRoute(screen: Screen, app: NuvoraViewModel, accounts: List<Account>, navigator: Navigator) {
    val isForm = screen is Screen.DebtEditor || screen is Screen.Payment
    val model = viewModel(rememberViewModelStoreOwner()) {
        DebtsViewModel(app.phone.api, app.answers, isForm, app::afterChange, app::ended, app::failedLate)
    }
    val state by model.state.collectAsStateWithLifecycle()
    val form = FormState(state.saving, state.saveError)
    val back = navigator::back
    val title = when (screen) {
        Screen.Debts -> "Deudas y préstamos"
        is Screen.Payment -> "Abono"
        else -> "Deuda"
    }
    Loaded(Asked(state.debts, state.loadError, state.old, model::retry), title, back) { debts ->
        when (screen) {
            is Screen.Debt -> DebtScreen(debts.find { it.id == screen.id }, accounts, navigator::open, back)
            is Screen.DebtEditor -> DebtEditor(
                debts.find { it.id == screen.id }, screen.kind, accounts, form,
                onSave = { record, input -> model.save(record, input, back) },
                onDelete = { id ->
                    model.delete(id) {
                        back()
                        // The screen of that debt has nothing left to show.
                        back()
                    }
                },
                onBack = back,
            )
            is Screen.Payment -> PaymentEditor(
                debts.find { it.id == screen.debtId }, screen.id, accounts, form,
                onSave = { debt, record, input -> model.save(debt, record, input, back) },
                onDelete = { debtId, id -> model.deletePayment(debtId, id, back) },
                onBack = back,
            )
            else -> DebtsScreen(debts, navigator::open, back)
        }
    }
}
