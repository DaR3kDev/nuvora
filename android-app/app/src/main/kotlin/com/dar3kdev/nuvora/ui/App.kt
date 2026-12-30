package com.dar3kdev.nuvora.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.core.Account
import com.dar3kdev.nuvora.core.NuvoraApi
import kotlinx.coroutines.launch

/** Changes something on the server: what to say when it is done, what to do then, and the change. */
typealias Write = (notice: String, onSaved: () -> Unit, action: suspend NuvoraApi.() -> Unit) -> Unit

@Composable
fun App(state: State, model: NuvoraViewModel) {
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        if (state.signedIn) SignedIn(state, model)
        else SignInScreen(state.saving, state.saveError) { user, password -> model.signIn(user, password) }
    }
}

@Composable
private fun SignedIn(state: State, model: NuvoraViewModel) {
    val navigator = rememberNavigator()
    val pager = rememberPagerState { Section.entries.size }
    val held = rememberSaveableStateHolder()
    val notices = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val opening = navigator.current
    val screen = opening?.screen
    val book = state.book
    LaunchedEffect(state.notice) {
        val notice = state.notice ?: return@LaunchedEffect
        notices.currentSnackbarData?.dismiss()
        // Not in this effect, which ends as soon as the notice is forgotten.
        scope.launch { notices.showSnackbar(notice) }
        model.forgetNotice()
    }
    // What went wrong in one form is not of the next one.
    LaunchedEffect(opening?.key) { model.forgetSaveError() }
    BackHandler(enabled = screen != null) { navigator.back() }

    Box(Modifier.fillMaxSize()) {
        // Kept while another screen is on top, so it comes back where it was.
        held.SaveableStateProvider(opening?.key ?: 0) {
            if (screen == null || book == null) {
                Sections(state, pager, navigator::open, model::load, model::signOut)
            } else {
                Opened(screen, state, model, navigator)
            }
        }
        SnackbarHost(
            notices,
            Modifier.align(Alignment.BottomCenter).navigationBarsPadding()
                .padding(bottom = if (screen == null) 88.dp else 80.dp),
        )
    }
}

@Composable
private fun Opened(screen: Screen, state: State, model: NuvoraViewModel, navigator: Navigator) {
    val book = state.book ?: return
    val form = FormState(state.saving, state.saveError)
    val write: Write = { notice, onSaved, action -> model.write(notice, onSaved, action) }
    val back = navigator::back
    when (screen) {
        is Screen.Movement -> MovementEditor(
            screen, book, state.lastAccountId, form, write, model::rememberAccount, back,
        )
        is Screen.Account -> AccountScreen(
            book.accounts.find { it.id == screen.id }, book, form, state.loading, model::load, navigator::open, write, back,
        )
        is Screen.AccountEditor -> AccountEditor(
            book.accounts.find { it.id == screen.id }, form, write, back, navigator::home,
        )
        is Screen.Pocket -> {
            val pocket = book.pockets.find { it.id == screen.id }
            // Also after each change, which leaves another balance or another book.
            LaunchedEffect(screen.id, book) { model.loadHistory(screen.id) }
            val history = state.history?.takeIf { it.first == screen.id }?.second
            PocketScreen(pocket, history, form, navigator::open, write, back)
        }
        is Screen.PocketEditor -> PocketEditor(
            book.pockets.find { it.id == screen.id }, book.openAccounts, form, write, back,
        )
        is Screen.PocketMove -> PocketMoveEditor(screen, book, form, write, back)
    }
}

/** The account to start with: the only one, or the one of the last movement. */
fun usualAccount(accounts: List<Account>, last: String?): String =
    (accounts.singleOrNull() ?: accounts.find { it.id == last })?.id.orEmpty()
