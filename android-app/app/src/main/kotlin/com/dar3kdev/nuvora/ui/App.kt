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
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.HomePart
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.core.Account
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.MovementType
import com.dar3kdev.nuvora.core.NuvoraApi
import com.dar3kdev.nuvora.core.Streak
import com.dar3kdev.nuvora.core.Waiting
import com.dar3kdev.nuvora.notices.ReminderSettings
import com.dar3kdev.nuvora.widgets.WidgetSettings
import java.time.LocalDate
import kotlinx.coroutines.launch

/** Changes something on the server: what to say when it is done, what to do then, and the change. */
typealias Write = (notice: String, onSaved: () -> Unit, action: suspend NuvoraApi.() -> Unit) -> Unit

/** A new movement, which without a connection waits on the phone. */
typealias Create = (notice: String, onSaved: () -> Unit, item: Waiting) -> Unit

@Composable
fun App(state: State, model: NuvoraViewModel) {
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        var first by rememberSaveable { mutableStateOf(SignInView.Known) }
        val leaving = { model.signOut(withoutLock = true) }
        when {
            !state.signedIn && !model.preferences.now.welcomeSeen -> WelcomeScreen(signedIn = false) {
                first = if (it) SignInView.New else SignInView.Known
                model.preferences.change { copy(welcomeSeen = true) }
            }
            !state.signedIn -> SignInScreen(
                state.saving, state.saveError,
                SignInActions(model::signIn, model::signUp, model::recover, model::forgetSaveError), first,
            )
            state.code != null -> KeepCodeScreen(state.code, model::codeKept)
            model.lock.locked && model.lock.appliesTo(state.user?.id) -> LockScreen(model.lock, leaving)
            else -> SignedIn(state, model)
        }
    }
}

@Composable
private fun SignedIn(state: State, model: NuvoraViewModel) {
    val navigator = rememberNavigator()
    val pager = rememberPagerState(model.preferences.now.startSection.coerceIn(Section.entries.indices)) { Section.entries.size }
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
    val arriving = model.arriving
    LaunchedEffect(arriving, book != null) {
        if (arriving == null || book == null) return@LaunchedEffect
        model.arriving = null
        navigator.home()
        // Without an account there is nowhere to write a movement down.
        if (arriving.screen != null && (arriving.screen !is Screen.Movement || book.openAccounts.isNotEmpty())) {
            navigator.open(arriving.screen)
        }
        pager.scrollToPage((arriving.section ?: return@LaunchedEffect).ordinal)
    }
    BackHandler(enabled = screen != null) { navigator.back() }

    Box(Modifier.fillMaxSize()) {
        // Kept while another screen is on top, so it comes back where it was.
        held.SaveableStateProvider(opening?.key ?: 0) {
            if (screen == null || book == null) {
                Sections(
                    state, pager, navigator::open, model::load,
                    { model.preferences.change { copy(hideAmounts = !hideAmounts) } },
                    remember { WaitingActions(model::sendWaiting, model::discard) },
                    homeExtras(state, model),
                    model::reload,
                )
            } else {
                Opened(screen, opening.key, state, model, navigator)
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
private fun Opened(screen: Screen, key: Int, state: State, model: NuvoraViewModel, navigator: Navigator) {
    val book = state.book ?: return
    val form = FormState(state.saving, state.saveError)
    val write: Write = { notice, onSaved, action -> model.write(notice, onSaved, action) }
    val account: Write = { notice, onSaved, action -> model.change(notice, onSaved, action) }
    val back = navigator::back
    val open = navigator::open
    val phone = model.phone
    val now = currentMonth(state)
    when (screen) {
        is Screen.Movement -> {
            var kind by rememberSaveable { mutableStateOf(screen.kind) }
            var round by rememberSaveable { mutableIntStateOf(0) }
            val preferences = LocalPreferences.current
            key(round) {
                MovementEditor(
                    screen.copy(kind = kind), book, listOf(preferences.usualAccountId, preferences.lastAccountId),
                    form, write, model::create, model::rememberAccount, back,
                    limits = { day ->
                        val month = Month.of(LocalDate.parse(day), state.user?.monthStart ?: 1)
                        Limits(month, model.budgets(month).value.orEmpty(), model.salary(month).value)
                    },
                    onCreated = {
                        // One that came with its account was for that alone.
                        if (preferences.keepAdding && screen.accountId == null) {
                            kind = it
                            round++
                        } else back()
                    },
                )
            }
        }
        is Screen.Account -> {
            val account = book.accounts.find { it.id == screen.id }
            val card = if (account?.cutoffDay == null) null
            else model.ask("card-${account.id}") { card(account.id) }.value?.status
            AccountScreen(
                account, book, form, state.loading, model::load, open, write, back, card, model.debts().value.orEmpty(),
            )
        }
        is Screen.AccountEditor -> AccountEditor(
            book.accounts.find { it.id == screen.id }, form, write, back, navigator::home,
        )
        is Screen.Pocket -> {
            val pocket = book.pockets.find { it.id == screen.id }
            // Also after each change, which leaves another balance or another book.
            LaunchedEffect(screen.id, book) { model.loadHistory(screen.id) }
            val history = state.history?.takeIf { it.first == screen.id }?.second
            PocketScreen(pocket, history, state.offline, form, navigator::open, write, back)
        }
        is Screen.PocketEditor -> PocketEditor(
            book.pockets.find { it.id == screen.id }, book.openAccounts, form, write, back,
        )
        is Screen.PocketMove -> PocketMoveEditor(screen, book, form, write, back)
        Screen.Search -> SearchScreen(
            { query -> model.ask("search-$query", keep = false) { search(query) } }, open, back,
        )
        Screen.Categories -> CategoriesScreen(book.categories, open, back)
        is Screen.CategoryEditor -> CategoryEditor(
            book.categories.find { it.id == screen.id }, model.salary(now).value?.plan?.parts.orEmpty(), form, write, back,
        )
        Screen.RecurringList -> Loaded(model.ask(Questions.recurring), "Movimientos que se repiten", back) {
            RecurringScreen(it, open, back)
        }
        is Screen.RecurringEditor -> Loaded(
            model.ask(Questions.recurring, forForm = true), "Movimiento que se repite", back,
        ) { all -> RecurringEditor(all.find { it.id == screen.id }, book, form, write, back) }
        Screen.Budgets -> {
            var month by rememberSaveable { mutableStateOf(now.key) }
            BudgetsScreen(Month(month), model.budgets(Month(month)), { month = it.key }, open, back)
        }
        is Screen.BudgetEditor -> {
            val history = model.history(now.shift(-1)).value
            Loaded(model.budgets(now, forForm = true), "Presupuesto", back) {
                BudgetEditor(screen.id, it, book, history, form, write, open, back)
            }
        }
        Screen.Debts -> Loaded(model.debts(), "Deudas y préstamos", back) { DebtsScreen(it, open, back) }
        is Screen.Debt -> Loaded(model.debts(), "Deuda", back) { all ->
            DebtScreen(all.find { it.id == screen.id }, book.accounts, open, back)
        }
        is Screen.DebtEditor -> Loaded(model.debts(forForm = true), "Deuda", back) { all ->
            DebtEditor(all.find { it.id == screen.id }, screen.kind, book.accounts, form, write, back) {
                navigator.back()
                navigator.back()
            }
        }
        is Screen.Payment -> Loaded(model.debts(forForm = true), "Abono", back) { all ->
            PaymentEditor(all.find { it.id == screen.debtId }, screen.id, book.accounts, form, write, back)
        }
        Screen.Salary -> {
            var month by rememberSaveable { mutableStateOf(now.key) }
            SalaryScreen(Month(month), model.salary(Month(month)), { month = it.key }, open, back)
        }
        Screen.SalaryEditor -> {
            val income = model.summary(now).value?.income ?: 0
            Loaded(model.salary(now, forForm = true), "Reparto del salario", back) {
                val expenses = book.categories.filter { it.type == MovementType.Expense }
                SalaryEditor(it.plan, income, expenses, book.pockets, form, write, back)
            }
        }
        Screen.Compare -> Loaded(model.history(now), "Comparar meses", back) { CompareScreen(it, back) }
        Screen.MonthSummary -> {
            val last = now.shift(-1)
            var month by rememberSaveable { mutableStateOf(last.key) }
            val shown = Month(month)
            // Seen here, the first screen does not offer it again.
            LaunchedEffect(last) { model.preferences.change { copy(summarySeen = last.key) } }
            MonthSummaryScreen(
                shown, model.summary(shown), model.summary(shown.shift(-1)), model.budgets(shown),
                { month = it.key }, open, back,
            )
        }
        Screen.Help -> HelpScreen(back) { open(Screen.Welcome) }
        Screen.Welcome -> WelcomeScreen(signedIn = true) { back() }
        Screen.Profile -> state.user?.let {
            ProfileScreen(it, model.lock.settings != null, phone.updater.state.release?.version, state.waiting.isNotEmpty(), open, model::signOut, back)
        }
        Screen.ProfileEditor -> state.user?.let { ProfileEditor(it, form, account, back) }
        Screen.Password -> PasswordScreen(form, account, back)
        Screen.RecoveryCode -> RecoveryCodeScreen(form, model::createCode, back)
        Screen.DeleteAccount -> DeleteAccountScreen(form, model::deleteUser, back)
        Screen.MonthStart -> MonthStartScreen(state.user?.monthStart ?: 1, form, account, back)
        Screen.Devices -> Loaded(model.ask("devices", keep = false) { devices() }, "Dispositivos", back) {
            DevicesScreen(it, form, write, open, back)
        }
        Screen.Security -> state.user?.let { SecurityScreen(model.lock, it.id, model::say, back) }
        Screen.Personalize -> PersonalizeScreen(book.openAccounts, book.pockets, model.preferences::change, open, back)
        Screen.Reminders -> state.user?.let { user ->
            RemindersScreen(
                phone.reminders.now?.takeIf { it.userId == user.id } ?: ReminderSettings(user.id),
                model.preferences.now.announceUpdates, rememberNoticePermission { phone.notifier.isAllowed }, phone.reminders::set,
                {
                    model.preferences.change { copy(announceUpdates = it) }
                    phone.updater.watch(it)
                },
                phone.notifier::test, back,
            )
        }
        Screen.Widgets -> state.user?.let { user ->
            val board by phone.board.now.collectAsState()
            val settings = phone.widgets.now?.takeIf { it.userId == user.id } ?: WidgetSettings(user.id)
            WidgetsScreen(settings, book.pockets, board.contents, phone.widgets::set, back)
        }
        Screen.Update -> {
            LaunchedEffect(Unit) { phone.updater.check(asked = true) }
            UpdateScreen(
                phone.updater.state,
                UpdateActions({ phone.updater.check(asked = true) }, phone.updater::install, phone.updater::cancel), back,
            )
        }
        Screen.ImportData -> ImportScreen(
            model.draftFor(key), book.openAccounts, book.categories, form,
            ImportActions(model::importRows, model::undoImport, model::say), open, back,
        )
        Screen.ExportData -> ExportScreen(form, model::export, model::say, back)
    }
}

/** The month in which the person is today. */
private fun currentMonth(state: State) = Month.of(LocalDate.now(), state.user?.monthStart ?: 1)

@Composable
private fun NuvoraViewModel.budgets(month: Month, forForm: Boolean = false) =
    ask(Questions.budgets(month), forForm)

@Composable
private fun NuvoraViewModel.salary(month: Month, forForm: Boolean = false) =
    ask(Questions.salary(month), forForm)

@Composable
private fun NuvoraViewModel.debts(forForm: Boolean = false) = ask(Questions.debts, forForm)

@Composable
private fun NuvoraViewModel.summary(month: Month) = ask(Questions.summary(month))

@Composable
private fun NuvoraViewModel.history(month: Month) = ask("history-${month.key}") { history(month) }

/** For how many days of the new month the last one is still news. */
private const val NEWS_DAYS = 7

@Composable
private fun homeExtras(state: State, model: NuvoraViewModel): HomeExtras {
    val book = state.book ?: return HomeExtras()
    val preferences = LocalPreferences.current
    val today = LocalDate.now()
    val now = currentMonth(state)
    val shown = HomePart.entries - preferences.hiddenParts
    val started = book.accounts.isNotEmpty()
    // The steps leave by themselves once everything is done.
    val finished = started && book.pockets.isNotEmpty() && book.transactions.isNotEmpty()
    LaunchedEffect(finished) { if (finished) model.preferences.change { copy(guideHidden = true) } }
    val last = now.shift(-1)
    val isNews = Month.of(today.minusDays(NEWS_DAYS.toLong()), state.user?.monthStart ?: 1) != now
    val closed = if (started && isNews && preferences.summarySeen != last.key) model.summary(last).value else null
    val reminders = model.phone.reminders
    val updates = model.phone.updater.state
    val askPermission = rememberNoticePermission { model.phone.notifier.isAllowed }
    return HomeExtras(
        offersReminders = started && !preferences.remindersOffered && reminders.now?.userId != state.user?.id,
        newVersion = updates.release?.version?.takeIf { it != updates.postponed },
        onReminders = { wanted ->
            val answered = { model.preferences.change { copy(remindersOffered = true) } }
            val user = state.user
            if (!wanted || user == null) answered()
            else askPermission { allowed ->
                answered()
                if (allowed) reminders.set(ReminderSettings(user.id).usual())
                model.say(
                    if (allowed) "Listo. Cámbialos cuando quieras en Perfil › Recordatorios"
                    else "Tu teléfono no lo permitió. Puedes activarlos en Perfil › Recordatorios",
                )
            }
        },
        onVersionLater = model.phone.updater::postpone,
        budgets = if (started && HomePart.Budgets in shown) model.budgets(book.month).value else null,
        salary = if (started && HomePart.Salary in shown) model.salary(book.month).value else null,
        streak = if (started && HomePart.Streak in shown && book.month == now) {
            val waits = state.waiting.any { it.date == "$today" && it.problem == null }
            model.ask(Questions.streak("$today")).value
                ?.let { if (waits && !it.today) Streak(it.days + 1, true) else it }
        } else null,
        closed = last.takeIf { closed != null && (closed.income > 0 || closed.expense > 0) },
        guide = !preferences.guideHidden && !finished,
        onQuietDay = { model.write("Listo, hoy también cuenta", {}) { markQuiet("$today") } },
        onClosedSeen = { model.preferences.change { copy(summarySeen = last.key) } },
        onGuideHidden = { model.preferences.change { copy(guideHidden = true) } },
    )
}

/** The account to start with: the only one, or the first of `usual` that is still open. */
fun usualAccount(accounts: List<Account>, usual: List<String>): String =
    accounts.singleOrNull()?.id ?: usual.find { id -> accounts.any { it.id == id } }.orEmpty()
