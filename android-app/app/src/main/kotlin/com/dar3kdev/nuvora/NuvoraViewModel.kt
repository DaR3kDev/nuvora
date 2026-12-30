package com.dar3kdev.nuvora

import android.app.Application
import android.net.ConnectivityManager
import android.net.Network
import android.os.SystemClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.dar3kdev.nuvora.core.Account
import com.dar3kdev.nuvora.core.ApiException
import com.dar3kdev.nuvora.core.Category
import com.dar3kdev.nuvora.core.Exported
import com.dar3kdev.nuvora.core.ImportedRow
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.Movement
import com.dar3kdev.nuvora.core.NuvoraApi
import com.dar3kdev.nuvora.core.OfflineException
import com.dar3kdev.nuvora.core.Outbox
import com.dar3kdev.nuvora.core.Pocket
import com.dar3kdev.nuvora.core.PocketMovement
import com.dar3kdev.nuvora.core.SignedOutException
import com.dar3kdev.nuvora.core.Summary
import com.dar3kdev.nuvora.core.Transaction
import com.dar3kdev.nuvora.core.Transfer
import com.dar3kdev.nuvora.core.User
import com.dar3kdev.nuvora.core.Waiting
import com.dar3kdev.nuvora.core.create
import com.dar3kdev.nuvora.ui.ImportDraft
import java.io.IOException
import java.time.LocalDate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.merge
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.Transient
import kotlinx.serialization.json.Json

/** Everything the screens show, as it was at one moment. */
@Serializable
data class Book(
    val month: Month,
    val summary: Summary,
    val transactions: List<Transaction>,
    val transfers: List<Transfer>,
    val categories: List<Category>,
    val accounts: List<Account>,
    val pockets: List<Pocket>,
) {
    /** From the newest. */
    @Transient
    val movements: List<Movement> =
        if (transfers.isEmpty()) transactions
        else (transactions + transfers).sortedByDescending(Movement::date)

    @Transient
    val openAccounts: List<Account> = accounts.filterNot(Account::archived)
}

/** What was last seen. It stays on the phone, to open without a connection. */
@Serializable
private data class LastSeen(val user: User, val book: Book, val day: String)

data class State(
    val signedIn: Boolean,
    val user: User? = null,
    val book: Book? = null,
    /** The day on which `book` was read. */
    val readOn: String? = null,
    /** The last time, the server could not be reached. */
    val offline: Boolean = false,
    /** New movements that are only on this phone, from the oldest. */
    val waiting: List<Waiting> = emptyList(),
    val sending: Boolean = false,
    /** Of the pocket that is open, by its id. */
    val history: Pair<String, List<PocketMovement>>? = null,
    val loading: Boolean = false,
    val loadError: String? = null,
    /** Something is being saved: its button waits. */
    val saving: Boolean = false,
    val saveError: String? = null,
    /** A code to recover the access, until the person says they kept it. */
    val code: String? = null,
    /** Said once, after saving. */
    val notice: String? = null,
)

private const val LAST_SEEN = "last-seen.json"
private const val FRESH_MS = 60_000L
private const val SETTLE_MS = 800L

/** The phone can say it is connected without reaching the server. */
private const val RETRY_MS = 60_000L

private val json = Json { ignoreUnknownKeys = true }

class NuvoraViewModel(application: Application) : AndroidViewModel(application) {
    val phone = application as NuvoraApp
    private val api = phone.api
    private val files = phone.files
    private val outbox = Outbox(files) { api.create(it) }
    val preferences = phone.preferences
    val answers = phone.answers
    val lock = phone.lock
    private val mutable = MutableStateFlow(blank(signedIn = api.hasSession))
    val state = mutable.asStateFlow()

    /** Where a notice or a widget wants to go, until the screens can take there. */
    var arriving by mutableStateOf<Place?>(null)
    private var draft = 0 to ImportDraft()
    private var loading: Job? = null
    private var sending: Job? = null

    /** Nothing until something was read from the server since the app opened. */
    private var loadedAt: Long? = null
    private var scheduled = false

    init {
        viewModelScope.launch { outbox.items.collect { items -> mutable.update { it.copy(waiting = items) } } }
        if (api.hasSession) viewModelScope.launch { showLastSeen() }
        viewModelScope.launch { keepOutside() }
    }

    /** What is chosen in the settings changes it too. Saving something changes the state several times. */
    private suspend fun keepOutside() {
        val chosen = snapshotFlow {
            listOf(phone.reminders.now, phone.widgets.now, preferences.now.hideAmounts, preferences.now.accent)
        }
        val seen = state.distinctUntilChanged { a, b ->
            a.signedIn == b.signedIn && a.user == b.user && a.book === b.book && a.waiting == b.waiting &&
                a.loading == b.loading && a.offline == b.offline
        }
        combine(seen, chosen) { state, _ -> state }.collectLatest {
            delay(SETTLE_MS)
            phone.outside.update(it)
        }
    }

    private fun blank(signedIn: Boolean) =
        State(signedIn, waiting = outbox.items.value)

    /** While the server answers, and also when it cannot. */
    private suspend fun showLastSeen() {
        val seen = withContext(Dispatchers.IO) {
            try {
                files.read(LAST_SEEN)?.let { json.decodeFromString<LastSeen>(it) }
            } catch (_: IllegalArgumentException) {
                // Of a version that kept something else.
                null
            }
        } ?: return
        if (!state.value.signedIn || state.value.book != null) return
        outbox.open(seen.user.id)
        mutable.update { it.copy(user = seen.user, book = seen.book, readOn = seen.day) }
    }

    /** When the app opens or comes back. What was just read is not asked for again. */
    fun refresh() {
        if (!state.value.signedIn || loading?.isActive == true) return
        val last = loadedAt
        if (last != null && SystemClock.elapsedRealtime() - last <= FRESH_MS) return
        if (last != null) answers.expire()
        load()
    }

    fun signIn(user: String, password: String) = save {
        files.delete(LAST_SEEN)
        api.signIn(user, password)
        enter()
    }

    fun signUp(user: String, password: String) = save {
        files.delete(LAST_SEEN)
        api.signUp(user, password)
        val code = try {
            api.createRecoveryCode(password)
        } catch (_: ApiException) {
            null
        }
        enter(code)
        if (code == null) say("Tu cuenta está lista, pero falta tu código de recuperación. Créalo en Perfil.")
    }

    fun recover(user: String, code: String, password: String) = save {
        files.delete(LAST_SEEN)
        enter(api.recover(user, code, password))
    }

    private fun enter(code: String? = null) {
        // The password was just typed: asking for the PIN too would be redundant.
        lock.unlock()
        mutable.value = blank(signedIn = true).copy(code = code)
        load()
    }

    fun createCode(password: String) = save {
        val code = api.createRecoveryCode(password)
        mutable.update { it.copy(code = code) }
    }

    fun codeKept() = mutable.update { it.copy(code = null) }

    /** Changes something of the person, and with it maybe their month. */
    fun change(notice: String, onSaved: () -> Unit, action: suspend NuvoraApi.() -> Unit) = save {
        api.action()
        loadedAt = null
        finish(notice, onSaved)
    }

    fun deleteUser(password: String) = save {
        loading?.cancelAndJoin()
        api.deleteUser(password)
        outbox.discardAll()
        lock.remove()
        phone.reminders.set(null)
        phone.widgets.set(null)
        forget()
        mutable.value = blank(signedIn = false).copy(notice = "Cuenta eliminada, con todo lo que registraste")
    }

    /** Who forgot the PIN leaves without it. */
    fun signOut(withoutLock: Boolean = false) = save {
        loading?.cancelAndJoin()
        api.signOut()
        if (withoutLock) lock.remove()
        forget()
        mutable.value = blank(signedIn = false)
    }

    /** What is waiting stays on the phone until the same person comes back. */
    private fun forget() {
        files.delete(LAST_SEEN)
        outbox.open(null)
        answers.clear()
        // They are of the accounts of who leaves.
        preferences.change { copy(lastAccountId = "", usualAccountId = "", pocketLooks = emptyMap()) }
        loadedAt = null
        scheduled = false
    }

    /** The month it asks for, or the one on screen. */
    fun load(month: Month? = null) {
        loading?.cancel()
        loading = viewModelScope.launch {
            mutable.update { it.copy(loading = true, loadError = null) }
            try {
                // What was last seen can be of another month, or from before a change made on the web.
                val opening = loadedAt == null
                val user = state.value.user?.takeUnless { opening } ?: api.user()
                val shown = month
                    ?: state.value.book?.month?.takeUnless { opening }
                    ?: Month.of(LocalDate.now(), user.monthStart ?: 1)
                show(user, read(shown))
                recordScheduled(user, shown)
                sendWaiting()
            } catch (reason: OfflineException) {
                mutable.update {
                    val error = if (it.book == null) reason.message else null
                    val notice = if (error == null && month != null) "Sin conexión no se puede ver otro mes." else it.notice
                    it.copy(loading = false, offline = true, loadError = error, notice = notice)
                }
            } catch (reason: ApiException) {
                if (!ended(reason)) mutable.update { it.copy(loading = false, loadError = reason.message) }
            }
        }
    }

    private suspend fun show(user: User, book: Book) {
        val today = "${LocalDate.now()}"
        loadedAt = SystemClock.elapsedRealtime()
        outbox.open(user.id)
        mutable.update { it.copy(user = user, book = book, readOn = today, offline = false, loading = false) }
        withContext(Dispatchers.IO) {
            try {
                files.write(LAST_SEEN, json.encodeToString(LastSeen(user, book, today)))
            } catch (_: IOException) {
                // Without space it only opens with a connection.
            }
        }
    }

    private suspend fun read(month: Month) = coroutineScope {
        val summary = async { api.summary(month) }
        val transactions = async { api.transactions(month) }
        val transfers = async { api.transfers(month) }
        val categories = async { api.categories() }
        val accounts = async { api.accounts() }
        val pockets = async { api.pockets() }
        Book(
            month, summary.await(), transactions.await(), transfers.await(),
            categories.await(), accounts.await(), pockets.await(),
        )
    }

    /** Once, with the screen already drawn: usually there is nothing to record. */
    private suspend fun recordScheduled(user: User, month: Month) {
        if (scheduled) return
        if (api.recordScheduled() > 0) {
            answers.expire()
            show(user, read(month))
        }
        scheduled = true
    }

    /** All of it again, because the person asked. */
    fun reload() {
        answers.expire()
        load()
    }

    fun loadHistory(pocketId: String) {
        viewModelScope.launch {
            try {
                val movements = api.pocketMovements(pocketId)
                mutable.update { it.copy(history = pocketId to movements) }
            } catch (_: OfflineException) {
                mutable.update { it.copy(offline = true) }
            } catch (reason: ApiException) {
                if (!ended(reason)) mutable.update { it.copy(loadError = reason.message) }
            }
        }
    }

    /** Changes something on the server and then reads everything again. */
    fun write(notice: String, onSaved: () -> Unit, action: suspend NuvoraApi.() -> Unit) = save {
        api.action()
        finish(notice, onSaved)
    }

    /** A new movement. Without a connection it stays on the phone and is sent later. */
    fun create(notice: String, onSaved: () -> Unit, item: Waiting) = save {
        val kept = try {
            api.create(item)
            false
        } catch (reason: OfflineException) {
            try {
                outbox.add(item)
            } catch (_: IOException) {
                // Without space it was not saved: the form stays open and says why.
                throw reason
            }
            true
        }
        finish(if (kept) "Guardado en este teléfono, por enviar" else notice, onSaved)
    }

    /** The file of one opening of its screen: another opening starts without it. */
    fun draftFor(opening: Int): ImportDraft {
        if (draft.first != opening) draft = opening to ImportDraft()
        return draft.second
    }

    fun importRows(rows: List<ImportedRow>) = save {
        val file = draft.second
        try {
            api.importRows(rows) { file.added += it }
            file.sent = rows.size
        } finally {
            changed()
        }
    }

    fun undoImport() = save {
        val file = draft.second
        api.undoImport(file.added)
        file.added = emptyList()
        file.sent = null
        finish("Importación deshecha") {}
    }

    fun export(onReady: (Exported) -> Unit) = save { onReady(api.export()) }

    private fun changed() {
        answers.expire()
        load()
    }

    private fun finish(notice: String, onSaved: () -> Unit) {
        mutable.update { it.copy(notice = notice) }
        answers.expire()
        onSaved()
        load()
    }

    /** While the app is on screen: sends and reads what it could not, as soon as there is a connection. */
    suspend fun followConnection() {
        val tries = flow {
            while (true) {
                delay(RETRY_MS)
                emit(Unit)
            }
        }
        merge(connections(), tries).collect {
            // Reading also sends.
            if (state.value.signedIn && state.value.offline && loading?.isActive != true) load() else sendWaiting()
        }
    }

    private fun connections() = callbackFlow {
        val manager = getApplication<Application>().getSystemService(ConnectivityManager::class.java)
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                trySend(Unit)
            }
        }
        manager.registerDefaultNetworkCallback(callback)
        awaitClose { manager.unregisterNetworkCallback(callback) }
    }

    /** What the server refused waits for the person. */
    fun sendWaiting() {
        if (sending?.isActive == true || outbox.items.value.all { it.problem != null }) return
        sending = viewModelScope.launch {
            mutable.update { it.copy(sending = true) }
            try {
                val sent = outbox.sendAll()
                if (sent > 0) {
                    answers.expire()
                    load()
                }
            } catch (reason: SignedOutException) {
                ended(reason)
            } finally {
                mutable.update { it.copy(sending = false) }
            }
        }
    }

    fun discard(id: String) = outbox.discard(id)

    fun rememberAccount(id: String) = preferences.change { copy(lastAccountId = id) }

    fun say(notice: String) = mutable.update { it.copy(notice = notice) }
    fun forgetNotice() = mutable.update { it.copy(notice = null) }
    fun forgetSaveError() = mutable.update { it.copy(saveError = null) }

    private fun save(action: suspend () -> Unit) {
        if (state.value.saving) return
        viewModelScope.launch {
            mutable.update { it.copy(saving = true, saveError = null) }
            try {
                action()
            } catch (reason: ApiException) {
                if (!ended(reason)) mutable.update { it.copy(saveError = reason.message) }
            } finally {
                mutable.update { it.copy(saving = false) }
            }
        }
    }

    fun ended(reason: ApiException): Boolean {
        if (reason !is SignedOutException) return false
        forget()
        mutable.value = blank(signedIn = false).copy(saveError = reason.message)
        return true
    }
}
