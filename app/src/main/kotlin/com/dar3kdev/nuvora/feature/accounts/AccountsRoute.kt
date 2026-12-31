package com.dar3kdev.nuvora.feature.accounts

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.rememberViewModelStoreOwner
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.feature.shared.ask
import com.dar3kdev.nuvora.feature.shared.form
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen

/** Joins each screen of the accounts with its ViewModel, which lasts as long as that screen is open. */
@Composable
fun AccountsRoute(screen: Screen, key: Int, app: NuvoraViewModel, book: Book, loading: Boolean, navigator: Navigator) {
    val id = if (screen is Screen.Account) screen.id else (screen as? Screen.AccountEditor)?.id
    val account = book.accounts.find { it.id == id }
    // Without its days there is nothing to ask. They can be written while its screen is open below.
    val cardId = account?.id?.takeIf { screen is Screen.Account && account.cutoffDay != null }
    val model = viewModel(rememberViewModelStoreOwner(), key = "card-$cardId") { AccountsViewModel(app.link, cardId) }
    val state by model.state.collectAsStateWithLifecycle()
    val back: () -> Unit = { navigator.close(key) }
    when (screen) {
        is Screen.Account -> AccountScreen(
            account, book, state.form, loading, app::load, navigator::open,
            onArchive = { model.setArchived(screen.id, it) },
            onBack = back,
            cardStatus = state.value?.status,
            debts = app.ask(Questions.debts).value.orEmpty(),
        )
        is Screen.AccountEditor -> AccountEditor(
            account, state.form,
            onSave = { record, input -> model.save(record, input, back) },
            // The screen of that account has nothing left to show.
            onDelete = { model.delete(it) { if (navigator.close(key)) navigator.home() } },
            onBack = back,
        )
        else -> Unit
    }
}
