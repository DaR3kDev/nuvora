package com.dar3kdev.nuvora

import android.app.Application
import android.net.ConnectivityManager
import android.net.Network
import android.os.SystemClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.dar3kdev.nuvora.data.ApiException
import com.dar3kdev.nuvora.data.NuvoraApi
import com.dar3kdev.nuvora.data.OfflineException
import com.dar3kdev.nuvora.data.Outbox
import com.dar3kdev.nuvora.data.SignedOutException
import com.dar3kdev.nuvora.data.Waiting
import com.dar3kdev.nuvora.data.create
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.ImportedRow
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.Movement
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.Summary
import com.dar3kdev.nuvora.domain.Transaction
import com.dar3kdev.nuvora.domain.Transfer
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.navigation.Place
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.NonCancellable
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
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.merge
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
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
private const val CODE = "recovery-code"
private const val FRESH_MS = 60_000L
private const val SETTLE_MS = 800L

private const val STILL_OPEN = "Saliste de este teléfono, pero el servidor no se enteró. Esa sesión se cierra sola en unos " +
    "días. Para cerrarla ya, entra con conexión y ve a Perfil › Dispositivos."

/** The phone can say it is connected without reaching the server. */
private const val RETRY_MS = 60_000L

private val json = Json { ignoreUnknownKeys = true }

class NuvoraViewModel(application: Application) : AndroidViewModel(application) {
    val phone = application as NuvoraApp
    private val api = phone.api
    private val copies = phone.copies
    private val outbox = Outbox(phone.files) { api.create(it) }
    val preferences = phone.preferences
    val answers = phone.answers
    val lock = phone.lock

    /** For the features that have their own ViewModel. */
    val link = AppLink(api, answers, ::afterChange, ::ended, ::failedLate)
    private val mutable = MutableStateFlow(blank(signedIn = api.hasSession))
    val state = mutable.asStateFlow()

    /** Where a notice or a widget wants to go, until the screens can take there. */
    var arriving by mutableStateOf<Place?>(null)
    private var draft = 0 to ImportDraft()
    private var exporting = 0 to ExportDraft()

    /** Grows when a form closes: what fails later is not of the next one. */
    private var forms = 0

    /** What was last seen, and the code, are written and deleted in order. */
    private val disk = Mutex()
    private var loading: Job? = null
    private var sending: Job? = null

    /** Nothing until something was read from the server since the app opened. */
    private var loadedAt: Long? = null
    private var scheduled = false

    /** Whether the month on screen is the one of today, and not one that the person went to see. */
    private var followsToday = true

    init {
        viewModelScope.launch { outbox.items.collect { items -> mutable.update { it.copy(waiting = items) } } }
        if (api.hasSession) {
            viewModelScope.launch { showLastSeen() }
            viewModelScope.launch { showCode() }
        }
        viewModelScope.launch { keepOutside() }
    }

    /** What is chosen in the settings changes it too. Saving something changes the state several times. */
    private suspend fun keepOutside() {
        val look = preferences.now.map { it.hideAmounts to it.accent }.distinctUntilChanged()
        val seen = state.distinctUntilChanged { a, b ->
            a.signedIn == b.signedIn && a.user == b.user && a.book === b.book && a.waiting == b.waiting &&
                a.loading == b.loading && a.offline == b.offline
        }
        combine(seen, phone.reminders.now, phone.widgets.now, look) { state, _, _, _ -> state }.collectLatest {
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
                copies.read(LAST_SEEN)?.let { json.decodeFromString<LastSeen>(it) }
            } catch (_: IllegalArgumentException) {
                // Of a version that kept something else.
                null
            }
        } ?: return
        fun isLate() = !state.value.signedIn || state.value.book != null
        if (isLate()) return
        outbox.open(seen.user.id)
        if (isLate()) return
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
        clean()
        api.signIn(user, password)
        enter()
    }

    fun signUp(user: String, password: String) = save {
        clean()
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
        clean()
        enter(api.recover(user, code, password))
    }

    private suspend fun enter(code: String? = null) {
        if (code != null) keep(code)
        // The password was just typed: asking for the PIN too would be redundant.
        lock.unlock()
        mutable.value = blank(signedIn = true).copy(code = code)
        load()
    }

    fun createCode(password: String) = save {
        val code = api.createRecoveryCode(password)
        keep(code)
        mutable.update { it.copy(code = code) }
    }

    fun codeKept() {
        mutable.update { it.copy(code = null) }
        viewModelScope.launch { withContext(NonCancellable) { onDisk { copies.delete(CODE) } } }
    }

    /** Until the person says they kept it: Android can close the app while they write it down somewhere else. */
    private suspend fun keep(code: String) = onDisk {
        try {
            copies.write(CODE, code)
        } catch (_: IOException) {
            // Without space it lasts while the app is open.
        }
    }

    private suspend fun showCode() {
        val code = onDisk { copies.read(CODE) } ?: return
        mutable.update { if (it.signedIn && it.code == null) it.copy(code = code) else it }
    }

    private suspend fun <T> onDisk(action: () -> T): T = disk.withLock { withContext(Dispatchers.IO) { action() } }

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
        val ended = api.signOut()
        if (withoutLock) lock.remove()
        forget()
        mutable.value = blank(signedIn = false).copy(saveError = if (ended) null else STILL_OPEN)
    }

    /** What is waiting stays on the phone until the same person comes back. */
    private fun forget() {
        // It would show again the month of who left.
        loading?.cancel()
        outbox.close()
        viewModelScope.launch { clean() }
        // They are of the accounts of who leaves.
        preferences.change { copy(lastAccountId = "", usualAccountId = "", pocketLooks = emptyMap()) }
        draft = 0 to ImportDraft()
        exporting = 0 to ExportDraft()
        loadedAt = null
        scheduled = false
    }

    /** Deletes what the last person saw. It is done to the end, and again before someone signs in. */
    private suspend fun clean() = withContext(NonCancellable) {
        answers.clear()
        onDisk {
            copies.delete(LAST_SEEN)
            copies.delete(CODE)
        }
    }

    /** The month it asks for, or the one on screen. The one of today gives way to the next by itself. */
    fun load(month: Month? = null) {
        loading?.cancel()
        loading = viewModelScope.launch {
            mutable.update { it.copy(loading = true, loadError = null) }
            try {
                // What was last seen can be of another month, or from before a change made on the web.
                val opening = loadedAt == null
                val user = state.value.user?.takeUnless { opening } ?: api.user()
                val shown = month
                    ?: state.value.book?.month?.takeUnless { opening || followsToday }
                    ?: monthOfToday(user)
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

    private fun monthOfToday(user: User) = Month.of(phone.today(), user.monthStart ?: 1)

    private suspend fun show(user: User, book: Book) {
        val today = "${phone.today()}"
        outbox.open(user.id)
        loadedAt = SystemClock.elapsedRealtime()
        followsToday = book.month == monthOfToday(user)
        mutable.update { it.copy(user = user, book = book, readOn = today, offline = false, loading = false) }
        disk.withLock {
            if (!state.value.signedIn) return
            withContext(Dispatchers.IO) {
                try {
                    copies.write(LAST_SEEN, json.encodeToString(LastSeen(user, book, today)))
                } catch (_: IOException) {
                    // Without space it only opens with a connection.
                }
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

    /** The file of one opening of its screen: another opening starts without it, unless it can still be finished or undone. */
    fun draftFor(opening: Int): ImportDraft {
        if (draft.first != opening) draft = opening to (draft.second.takeIf(ImportDraft::isHalfDone) ?: ImportDraft())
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

    fun exportFor(opening: Int): ExportDraft {
        if (exporting.first != opening) exporting = opening to ExportDraft()
        return exporting.second
    }

    fun export() {
        // Who leaves before it is ready does not get it in the next one.
        val file = exporting.second
        save { file.ready = api.export() }
    }

    private fun changed() {
        answers.expire()
        load()
    }

    /** A screen with its own ViewModel changed something on the server. */
    fun afterChange(notice: String) {
        // They can have left before the server answered.
        if (state.value.signedIn) finish(notice) {}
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

    fun discard(id: String) {
        viewModelScope.launch { outbox.discard(id) }
    }

    fun rememberAccount(id: String) = preferences.change { copy(lastAccountId = id) }

    fun say(notice: String) = mutable.update { it.copy(notice = notice) }
    fun forgetNotice() = mutable.update { it.copy(notice = null) }

    /** Its form is no longer open, nor what went wrong in it. */
    fun leaveForm() {
        forms++
        mutable.update { it.copy(saveError = null) }
    }

    /** Their form is closed, so it has no place to say it. */
    fun failedLate(reason: String) {
        if (state.value.signedIn) say("Lo último no se completó. $reason")
    }

    private fun save(action: suspend () -> Unit) {
        if (state.value.saving) return
        val form = forms
        viewModelScope.launch {
            mutable.update { it.copy(saving = true, saveError = null) }
            try {
                action()
            } catch (reason: ApiException) {
                if (!ended(reason)) {
                    if (form == forms) mutable.update { it.copy(saveError = reason.message) } else failedLate(reason.message.orEmpty())
                }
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
