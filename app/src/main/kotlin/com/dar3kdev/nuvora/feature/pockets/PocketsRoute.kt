package com.dar3kdev.nuvora.feature.pockets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.rememberViewModelStoreOwner
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.feature.shared.asked
import com.dar3kdev.nuvora.feature.shared.form
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen

/** Joins each screen of the pockets with its ViewModel, which lasts as long as that screen is open. */
@Composable
fun PocketsRoute(screen: Screen, key: Int, app: NuvoraViewModel, book: Book, navigator: Navigator) {
    val model = viewModel(rememberViewModelStoreOwner()) { PocketsViewModel(app.link, (screen as? Screen.Pocket)?.id) }
    val state by model.state.collectAsStateWithLifecycle()
    val open = navigator::open
    val back: () -> Unit = { navigator.close(key) }
    when (screen) {
        is Screen.Pocket -> PocketScreen(
            book.pockets.find { it.id == screen.id }, book.pockets, state.asked(model::retry), state.form, open,
            onStatus = { model.setStatus(screen.id, it) },
            onDelete = { model.delete(screen.id, back) },
            change = app.preferences::change,
            onBack = back,
        )
        is Screen.PocketEditor -> PocketEditor(
            book.pockets.find { it.id == screen.id }, book.openAccounts, state.form,
            onSave = { record, input ->
                model.save(record, input) {
                    // A new one is empty: the next thing to do is to put money in it.
                    if (record.isNew) navigator.replace(key, Screen.Pocket(record.id)) else back()
                }
            },
            onOpen = open,
            onBack = back,
        )
        is Screen.PocketMove -> PocketMoveEditor(
            screen, book, state.form, { id, pocket, input -> model.move(id, pocket, input, back) }, back,
        )
        else -> Unit
    }
}
