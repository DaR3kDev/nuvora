package com.dar3kdev.nuvora.feature.salary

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
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.feature.shared.Loaded
import com.dar3kdev.nuvora.feature.shared.ask
import com.dar3kdev.nuvora.feature.shared.asked
import com.dar3kdev.nuvora.feature.shared.form
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen

/** Joins the form of the salary with its ViewModel, which lasts as long as it is open, and the screen with the month it shows. */
@Composable
fun SalaryRoute(screen: Screen, key: Int, app: NuvoraViewModel, book: Book, now: Month, navigator: Navigator) {
    val back: () -> Unit = { navigator.close(key) }
    if (screen != Screen.SalaryEditor) {
        var month by rememberSaveable { mutableStateOf(now.key) }
        SalaryScreen(Month(month), app.ask(Questions.salary(Month(month))), { month = it.key }, navigator::open, back)
        return
    }
    val model = viewModel(rememberViewModelStoreOwner(), key = now.key) { SalaryViewModel(app.link, now) }
    val state by model.state.collectAsStateWithLifecycle()
    val income = app.ask(Questions.summary(now)).value?.income ?: 0
    Loaded(state.asked(model::retry), "Reparto del salario", back) { salary ->
        SalaryEditor(
            salary.plan, income, book.categories.filter { it.type == MovementType.Expense }, book.pockets, state.form,
            onSave = { model.save(it, back) },
            onDelete = { model.delete(back) },
            onBack = back,
        )
    }
}
