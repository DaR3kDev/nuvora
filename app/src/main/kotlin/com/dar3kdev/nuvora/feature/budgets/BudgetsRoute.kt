package com.dar3kdev.nuvora.feature.budgets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.rememberViewModelStoreOwner
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.feature.shared.Loaded
import com.dar3kdev.nuvora.feature.shared.ask
import com.dar3kdev.nuvora.feature.shared.asked
import com.dar3kdev.nuvora.feature.shared.form
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen

/** Joins the form of a budget with its ViewModel, which lasts as long as it is open, and the list with the month it shows. */
@Composable
fun BudgetsRoute(screen: Screen, key: Int, app: NuvoraViewModel, book: Book, now: Month, navigator: Navigator) {
    val back: () -> Unit = { navigator.close(key) }
    if (screen !is Screen.BudgetEditor) {
        var month by rememberSaveable { mutableStateOf(now.key) }
        BudgetsScreen(Month(month), app.ask(Questions.budgets(Month(month))), { month = it.key }, navigator::open, back)
        return
    }
    val model = viewModel(rememberViewModelStoreOwner(), key = now.key) { BudgetsViewModel(app.link, now) }
    val state by model.state.collectAsStateWithLifecycle()
    val history = app.ask(Questions.history(now.shift(-1))).value
    Loaded(state.asked(model::retry), "Presupuesto", back) { budgets ->
        BudgetEditor(
            screen.id, budgets, book, history, state.form,
            onSave = { categoryId, limit -> model.save(categoryId, limit, isNew = screen.id == null, back) },
            onDelete = { model.delete(it, back) },
            onOpen = navigator::open,
            onBack = back,
        )
    }
}
