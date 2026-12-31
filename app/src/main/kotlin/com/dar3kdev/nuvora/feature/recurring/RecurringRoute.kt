package com.dar3kdev.nuvora.feature.recurring

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.rememberViewModelStoreOwner
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.feature.shared.Loaded
import com.dar3kdev.nuvora.feature.shared.asked
import com.dar3kdev.nuvora.feature.shared.form
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen

/** Joins each screen of what repeats with its ViewModel, which lasts as long as that screen is open. */
@Composable
fun RecurringRoute(screen: Screen, key: Int, app: NuvoraViewModel, book: Book, navigator: Navigator) {
    val model = viewModel(rememberViewModelStoreOwner()) { RecurringViewModel(app.link, forForm = screen is Screen.RecurringEditor) }
    val state by model.state.collectAsStateWithLifecycle()
    val back: () -> Unit = { navigator.close(key) }
    val title = if (screen is Screen.RecurringEditor) "Movimiento que se repite" else "Movimientos que se repiten"
    Loaded(state.asked(model::retry), title, back) { all ->
        if (screen is Screen.RecurringEditor) RecurringEditor(
            all.find { it.id == screen.id }, book, state.form,
            onSave = { record, input -> model.save(record, input, back) },
            onDelete = { model.delete(it, back) },
            onOpen = navigator::open,
            onBack = back,
        )
        else RecurringScreen(all, navigator::open, back)
    }
}
