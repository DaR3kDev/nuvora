package com.dar3kdev.nuvora.feature

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ContentTransform
import androidx.compose.animation.EnterExitState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarData
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.design.CardShape
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Mood
import com.dar3kdev.nuvora.design.RabbitFace
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Streak
import com.dar3kdev.nuvora.feature.accounts.AccountEditor
import com.dar3kdev.nuvora.feature.accounts.AccountScreen
import com.dar3kdev.nuvora.feature.budgets.BudgetEditor
import com.dar3kdev.nuvora.feature.budgets.BudgetsScreen
import com.dar3kdev.nuvora.feature.categories.CategoriesScreen
import com.dar3kdev.nuvora.feature.categories.CategoryEditor
import com.dar3kdev.nuvora.feature.debts.DebtsRoute
import com.dar3kdev.nuvora.feature.help.HelpScreen
import com.dar3kdev.nuvora.feature.help.WelcomeScreen
import com.dar3kdev.nuvora.feature.home.HomeExtras
import com.dar3kdev.nuvora.feature.home.home
import com.dar3kdev.nuvora.feature.importing.ExportScreen
import com.dar3kdev.nuvora.feature.importing.ImportActions
import com.dar3kdev.nuvora.feature.importing.ImportScreen
import com.dar3kdev.nuvora.feature.movements.Limits
import com.dar3kdev.nuvora.feature.movements.MovementEditor
import com.dar3kdev.nuvora.feature.movements.SearchScreen
import com.dar3kdev.nuvora.feature.pockets.PocketEditor
import com.dar3kdev.nuvora.feature.pockets.PocketMoveEditor
import com.dar3kdev.nuvora.feature.pockets.PocketScreen
import com.dar3kdev.nuvora.feature.profile.DeleteAccountScreen
import com.dar3kdev.nuvora.feature.profile.DevicesScreen
import com.dar3kdev.nuvora.feature.profile.MonthStartScreen
import com.dar3kdev.nuvora.feature.profile.PasswordScreen
import com.dar3kdev.nuvora.feature.profile.ProfileEditor
import com.dar3kdev.nuvora.feature.profile.ProfileScreen
import com.dar3kdev.nuvora.feature.profile.RecoveryCodeScreen
import com.dar3kdev.nuvora.feature.recurring.RecurringEditor
import com.dar3kdev.nuvora.feature.recurring.RecurringScreen
import com.dar3kdev.nuvora.feature.reports.CompareScreen
import com.dar3kdev.nuvora.feature.reports.MonthSummaryScreen
import com.dar3kdev.nuvora.feature.salary.SalaryEditor
import com.dar3kdev.nuvora.feature.salary.SalaryScreen
import com.dar3kdev.nuvora.feature.session.ArrivalScreen
import com.dar3kdev.nuvora.feature.session.KeepCodeScreen
import com.dar3kdev.nuvora.feature.session.LockScreen
import com.dar3kdev.nuvora.feature.session.SecurityScreen
import com.dar3kdev.nuvora.feature.session.SignInActions
import com.dar3kdev.nuvora.feature.session.SignInScreen
import com.dar3kdev.nuvora.feature.session.SignInView
import com.dar3kdev.nuvora.feature.settings.PersonalizeScreen
import com.dar3kdev.nuvora.feature.settings.RemindersScreen
import com.dar3kdev.nuvora.feature.settings.WidgetsScreen
import com.dar3kdev.nuvora.feature.settings.rememberNoticePermission
import com.dar3kdev.nuvora.feature.settings.test
import com.dar3kdev.nuvora.feature.shared.Asked
import com.dar3kdev.nuvora.feature.shared.Loaded
import com.dar3kdev.nuvora.feature.shared.LocalPreferences
import com.dar3kdev.nuvora.feature.shared.WaitingActions
import com.dar3kdev.nuvora.feature.shared.Write
import com.dar3kdev.nuvora.feature.shared.ask
import com.dar3kdev.nuvora.feature.update.UpdateActions
import com.dar3kdev.nuvora.feature.update.UpdateScreen
import com.dar3kdev.nuvora.navigation.Navigator
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.Section
import com.dar3kdev.nuvora.navigation.rememberNavigator
import com.dar3kdev.nuvora.notices.ReminderSettings
import com.dar3kdev.nuvora.platform.HomePart
import com.dar3kdev.nuvora.platform.LockState
import com.dar3kdev.nuvora.widgets.WidgetSettings
import java.time.LocalDate
import kotlinx.coroutines.launch

@Composable
fun App(state: State, lock: LockState, model: NuvoraViewModel) {
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        val leaving = { model.signOut(withoutLock = true) }
        when {
            !state.signedIn -> SignedOut(state, model)
            // Before anything else: with the code, whoever sees it can change the password.
            lock.locked && lock.appliesTo(state.user?.id) -> LockScreen(model.lock, leaving)
            state.code != null -> KeepCodeScreen(state.code, model::codeKept)
            else -> SignedIn(state, lock, model)
        }
    }
}

private enum class Door { Arrival, Tour, SignIn }

/** From the landscape that receives the person to their account. */
@Composable
private fun SignedOut(state: State, model: NuvoraViewModel) {
    // What there is to tell, such as that the session ended, is told where they sign in.
    var door by rememberSaveable { mutableStateOf(if (state.saveError == null) Door.Arrival else Door.SignIn) }
    var first by rememberSaveable { mutableStateOf(SignInView.Known) }
    val isFirst = !LocalPreferences.current.welcomeSeen
    val signIn = { view: SignInView ->
        first = view
        door = Door.SignIn
    }
    val back = {
        model.leaveForm()
        door = Door.Arrival
    }
    BackHandler(door != Door.Arrival) { back() }
    AnimatedContent(door, transitionSpec = { walk(isForward = targetState > initialState) }) { shown ->
        when (shown) {
            Door.Arrival -> ArrivalScreen(
                isFirst,
                onStart = { if (isFirst) door = Door.Tour else signIn(SignInView.New) },
                onKnown = { signIn(SignInView.Known) },
                onTour = { door = Door.Tour },
            )
            Door.Tour -> WelcomeScreen(signedIn = false) { isNew ->
                model.preferences.change { copy(welcomeSeen = true) }
                signIn(if (isNew) SignInView.New else SignInView.Known)
            }
            Door.SignIn -> SignInScreen(
                state.saving, state.saveError,
                SignInActions(model::signIn, model::signUp, model::recover, model::leaveForm), first, back,
            )
        }
    }
}

@Composable
private fun SignedIn(state: State, lock: LockState, model: NuvoraViewModel) {
    val navigator = rememberNavigator()
    val pager = rememberPagerState(LocalPreferences.current.startSection.coerceIn(Section.entries.indices)) { Section.entries.size }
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
    LaunchedEffect(opening?.key) { model.leaveForm() }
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
        AnimatedContent(
            opening,
            contentKey = { it?.key ?: 0 },
            transitionSpec = { walk(isForward = (targetState?.key ?: 0) > (initialState?.key ?: 0)) },
        ) { shown ->
            // The one that leaves does not take the touches of the one that comes.
            val leaves = transition.targetState == EnterExitState.PostExit
            Box(Modifier.fillMaxSize().then(if (leaves) Modifier.untouchable() else Modifier)) {
                // Kept while another screen is on top, so it comes back where it was.
                held.SaveableStateProvider(shown?.key ?: 0) {
                    val screen = shown?.screen
                    if (screen == null || book == null) {
                        Sections(
                            state, pager, navigator::open, model::load,
                            { model.preferences.change { copy(hideAmounts = !hideAmounts) } },
                            remember { WaitingActions(model::sendWaiting, model::discard) },
                            homeExtras(state, model),
                            model::reload,
                        )
                    } else {
                        Opened(screen, shown.key, state, lock, model, navigator) { said, undo ->
                            scope.launch {
                                if (notices.showSnackbar(said, "Deshacer", duration = SnackbarDuration.Short) == SnackbarResult.ActionPerformed) undo()
                            }
                        }
                    }
                }
            }
        }
        SnackbarHost(
            notices,
            Modifier.align(Alignment.BottomCenter).navigationBarsPadding()
                .padding(bottom = if (screen == null) 88.dp else 80.dp),
        ) { Said(it) }
    }
}

/** Going in, the next screen comes from the front. Going back, the last one goes away towards it. */
private fun walk(isForward: Boolean): ContentTransform = if (isForward) {
    slideInHorizontally(tween(320)) { it / 5 } + fadeIn(tween(220)) togetherWith scaleOut(tween(320), 0.94f) + fadeOut(tween(160))
} else {
    scaleIn(tween(320), 0.94f) + fadeIn(tween(220)) togetherWith slideOutHorizontally(tween(280)) { it / 5 } + fadeOut(tween(160))
}

private fun Modifier.untouchable() = pointerInput(Unit) {
    awaitPointerEventScope {
        while (true) awaitPointerEvent(PointerEventPass.Initial).changes.forEach { it.consume() }
    }
}

/** What was just done, told by the rabbit. */
@Composable
private fun Said(notice: SnackbarData) {
    val action = notice.visuals.actionLabel
    Snackbar(
        Modifier.padding(12.dp),
        action = action?.let { { TextButton(notice::performAction) { Text(it, color = MaterialTheme.colorScheme.inversePrimary) } } },
        shape = CardShape,
    ) {
        Row(Modifier, Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
            RabbitFace(Mood.Hello, 32.dp)
            Text(notice.visuals.message, Modifier.weight(1f))
        }
    }
}

@Composable
private fun Opened(
    screen: Screen,
    key: Int,
    state: State,
    lock: LockState,
    model: NuvoraViewModel,
    navigator: Navigator,
    /** Says what was done, and how to go back on it. */
    offerUndo: (said: String, undo: () -> Unit) -> Unit,
) {
    val book = state.book ?: return
    val form = FormState(state.saving, state.saveError)
    val write: Write = { notice, onSaved, action -> model.write(notice, onSaved, action) }
    val account: Write = { notice, onSaved, action -> model.change(notice, onSaved, action) }
    // Also what a form does once it is saved, when it may no longer be open.
    val back: () -> Unit = { navigator.close(key) }
    val open = navigator::open
    val phone = model.phone
    val now = currentMonth(state)
    when (screen) {
        is Screen.Movement -> {
            var kind by rememberSaveable { mutableStateOf(screen.kind) }
            var round by rememberSaveable { mutableIntStateOf(0) }
            val preferences = LocalPreferences.current
            val earlier = model.ask(Questions.transactions(now.shift(-1))).value.orEmpty()
            key(round) {
                MovementEditor(
                    screen.copy(kind = kind), book, listOf(preferences.usualAccountId, preferences.lastAccountId),
                    form, write, model::create, model::rememberAccount, back,
                    limits = { day ->
                        val month = Month.of(LocalDate.parse(day), state.user?.monthStart ?: 1)
                        Limits(month, model.budgets(month).value.orEmpty(), model.salary(month).value)
                    },
                    earlier = earlier,
                    onOpen = open,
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
                account, book, form, state.loading, model::load, open, write, back, card,
                model.ask(Questions.debts).value.orEmpty(),
            )
        }
        is Screen.AccountEditor -> AccountEditor(
            book.accounts.find { it.id == screen.id }, form, write, back,
            // The screen of that account has nothing left to show.
            onDeleted = { if (navigator.close(key)) navigator.home() },
        )
        is Screen.Pocket -> {
            val pocket = book.pockets.find { it.id == screen.id }
            val history = if (pocket == null) Asked(emptyList())
            else model.ask("pocket-${pocket.id}", keep = false) { pocketMovements(pocket.id) }
            PocketScreen(pocket, book.pockets, history, form, open, write, model.preferences::change, back)
        }
        is Screen.PocketEditor -> PocketEditor(
            book.pockets.find { it.id == screen.id }, book.openAccounts, form, write, open, back,
            onCreated = { navigator.replace(key, Screen.Pocket(it)) },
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
        ) { all -> RecurringEditor(all.find { it.id == screen.id }, book, form, write, open, back) }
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
        Screen.Debts, is Screen.Debt, is Screen.DebtEditor, is Screen.Payment ->
            DebtsRoute(screen, model, book.accounts, navigator)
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
            val updates by phone.updater.state.collectAsState()
            ProfileScreen(it, lock.settings != null, updates.release?.version, state.waiting.isNotEmpty(), open, model::signOut, back)
        }
        Screen.ProfileEditor -> state.user?.let { ProfileEditor(it, form, account, back) }
        Screen.Password -> PasswordScreen(form, account, back)
        Screen.RecoveryCode -> RecoveryCodeScreen(form, model::createCode, back)
        Screen.DeleteAccount -> DeleteAccountScreen(form, model::deleteUser, back, open)
        Screen.MonthStart -> MonthStartScreen(state.user?.monthStart ?: 1, form, account, back)
        Screen.Devices -> Loaded(model.ask("devices", keep = false) { devices() }, "Dispositivos", back) {
            DevicesScreen(it, form, write, open, back)
        }
        Screen.Security -> state.user?.let { SecurityScreen(model.lock, it.id, model::say, back) }
        Screen.Personalize -> PersonalizeScreen(
            book.openAccounts, book.pockets, model.preferences::change, open, back, state.user, book.summary.available,
        ) {
            val before = model.preferences.now.value
            model.preferences.change { original() }
            offerUndo("Todo quedó como al principio") { model.preferences.change { before } }
        }
        Screen.Reminders -> state.user?.let { user ->
            val reminders by phone.reminders.now.collectAsState()
            RemindersScreen(
                reminders?.takeIf { it.userId == user.id } ?: ReminderSettings(user.id),
                LocalPreferences.current.announceUpdates, rememberNoticePermission { phone.notifier.isAllowed }, phone.reminders::set,
                {
                    model.preferences.change { copy(announceUpdates = it) }
                    phone.updater.watch(it)
                },
                phone.notifier::test, back,
            )
        }
        Screen.Widgets -> state.user?.let { user ->
            val board by phone.board.now.collectAsState()
            val settings by phone.widgets.now.collectAsState()
            WidgetsScreen(settings?.takeIf { it.userId == user.id } ?: WidgetSettings(user.id), book.pockets, board.contents, phone.widgets::set, back)
        }
        Screen.Update -> {
            val updates by phone.updater.state.collectAsState()
            LaunchedEffect(Unit) { phone.updater.check(asked = true) }
            UpdateScreen(
                updates,
                UpdateActions({ phone.updater.check(asked = true) }, phone.updater::install, phone.updater::cancel), back,
            )
        }
        Screen.ImportData -> ImportScreen(
            model.draftFor(key), book.openAccounts, book.categories, form,
            ImportActions(model::importRows, model::undoImport, model::say), open, back,
        )
        Screen.ExportData -> ExportScreen(model.exportFor(key), form, model::export, model::say, back)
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
    // Asked for already, so the form of a new movement knows at once what is usual.
    if (started) model.ask(Questions.transactions(now.shift(-1)))
    // The month on screen can be empty, and the person not be new.
    val hasExpense = book.transactions.isNotEmpty() ||
        (started && !preferences.guideHidden && model.history(now).value?.months?.any { it.expense > 0 } == true)
    // The steps leave by themselves once everything is done.
    val finished = started && book.pockets.isNotEmpty() && hasExpense
    LaunchedEffect(finished) { if (finished) model.preferences.change { copy(guideHidden = true) } }
    val last = now.shift(-1)
    val isNews = Month.of(today.minusDays(NEWS_DAYS.toLong()), state.user?.monthStart ?: 1) != now
    val closed = if (started && isNews && preferences.summarySeen != last.key) model.summary(last).value else null
    val reminders by model.phone.reminders.now.collectAsState()
    val updates by model.phone.updater.state.collectAsState()
    val askPermission = rememberNoticePermission { model.phone.notifier.isAllowed }
    return HomeExtras(
        // One thing at a time: after the first steps.
        offersReminders = started && (preferences.guideHidden || finished) && !preferences.remindersOffered && reminders?.userId != state.user?.id,
        newVersion = updates.release?.version?.takeIf { it != updates.postponed },
        onReminders = { wanted ->
            val answered = { model.preferences.change { copy(remindersOffered = true) } }
            val user = state.user
            if (!wanted || user == null) answered()
            else askPermission { allowed ->
                answered()
                if (allowed) model.phone.reminders.set(ReminderSettings(user.id).usual())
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
        hasExpense = hasExpense,
        onQuietDay = { model.write("Listo, hoy también cuenta", {}) { markQuiet("$today") } },
        onClosedSeen = { model.preferences.change { copy(summarySeen = last.key) } },
        onGuideHidden = { model.preferences.change { copy(guideHidden = true) } },
    )
}
