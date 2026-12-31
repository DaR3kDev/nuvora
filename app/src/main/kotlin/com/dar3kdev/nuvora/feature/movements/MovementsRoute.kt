package com.dar3kdev.nuvora.feature.movements

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.rememberViewModelStoreOwner
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.feature.shared.LocalPreferences
import com.dar3kdev.nuvora.feature.shared.ask
import com.dar3kdev.nuvora.feature.shared.form
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate

/** Joins the form of a movement with its ViewModel, which lasts as long as it is open, and the search with its answers. */
@Composable
fun MovementsRoute(screen: Screen, key: Int, app: NuvoraViewModel, book: Book, monthStart: Int, navigator: Navigator) {
    val back: () -> Unit = { navigator.close(key) }
    when (screen) {
        is Screen.Movement -> Editor(screen, app, book, monthStart, navigator::open, back) { kind ->
            navigator.replace(key, screen.copy(kind = kind))
        }
        Screen.Search -> SearchScreen(
            { query -> app.ask("search-$query", keep = false) { search(query) } }, navigator::open, back,
        )
        else -> Unit
    }
}

@Composable
private fun Editor(
    screen: Screen.Movement,
    app: NuvoraViewModel,
    book: Book,
    monthStart: Int,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
    /** Another one, empty. */
    onNext: (Kind) -> Unit,
) {
    val model = viewModel(rememberViewModelStoreOwner()) { MovementsViewModel(app.link, app::sendOrKeep) }
    val state by model.state.collectAsStateWithLifecycle()
    val preferences = LocalPreferences.current
    val lastMonth = Month.of(LocalDate.now(), monthStart).shift(-1)
    val earlier = app.ask(Questions.transactions(lastMonth)).value.orEmpty()
    val onSaved = { record: Record, saved: Kind ->
        // One that came with its account was for that alone.
        if (record.isNew && preferences.keepAdding && screen.accountId == null) onNext(saved) else onBack()
    }
    MovementEditor(
        screen, book, listOf(preferences.usualAccountId, preferences.lastAccountId), state.form,
        MovementActions(
            save = { record, input, category ->
                app.rememberAccount(input.accountId)
                val saved = if (input.type == MovementType.Income) Kind.Income else Kind.Expense
                model.save(record, input, category) { onSaved(record, saved) }
            },
            transfer = { record, input, target -> model.save(record, input, target) { onSaved(record, Kind.Transfer) } },
            delete = { id, deleted -> model.delete(id, deleted, onBack) },
        ),
        onBack,
        limits = { day ->
            val month = Month.of(LocalDate.parse(day), monthStart)
            Limits(month, app.ask(Questions.budgets(month)).value.orEmpty(), app.ask(Questions.salary(month)).value)
        },
        earlier = earlier,
        onOpen = onOpen,
    )
}
