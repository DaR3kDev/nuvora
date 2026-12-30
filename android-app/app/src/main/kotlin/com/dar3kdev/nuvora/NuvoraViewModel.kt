package com.dar3kdev.nuvora

import android.app.Application
import android.content.Context
import android.os.SystemClock
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.dar3kdev.nuvora.core.Account
import com.dar3kdev.nuvora.core.ApiException
import com.dar3kdev.nuvora.core.Category
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.Movement
import com.dar3kdev.nuvora.core.NuvoraApi
import com.dar3kdev.nuvora.core.Pocket
import com.dar3kdev.nuvora.core.PocketMovement
import com.dar3kdev.nuvora.core.SignedOutException
import com.dar3kdev.nuvora.core.Summary
import com.dar3kdev.nuvora.core.Transaction
import com.dar3kdev.nuvora.core.Transfer
import com.dar3kdev.nuvora.core.User
import java.time.LocalDate
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** Everything the screens show, as it was at one moment. */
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
    val movements: List<Movement> =
        if (transfers.isEmpty()) transactions
        else (transactions + transfers).sortedByDescending(Movement::date)

    val openAccounts: List<Account> = accounts.filterNot(Account::archived)
}

data class State(
    val signedIn: Boolean,
    val user: User? = null,
    val book: Book? = null,
    /** Of the pocket that is open, by its id. */
    val history: Pair<String, List<PocketMovement>>? = null,
    val lastAccountId: String? = null,
    val loading: Boolean = false,
    val loadError: String? = null,
    /** Something is being saved: its button waits. */
    val saving: Boolean = false,
    val saveError: String? = null,
    /** Said once, after saving. */
    val notice: String? = null,
)

private const val LAST_ACCOUNT = "lastAccount"
private const val FRESH_MS = 60_000L

class NuvoraViewModel(application: Application) : AndroidViewModel(application) {
    private val api = (application as NuvoraApp).api
    private val preferences = application.getSharedPreferences("preferences", Context.MODE_PRIVATE)
    private val mutable = MutableStateFlow(blank(signedIn = api.hasSession))
    val state = mutable.asStateFlow()
    private var loading: Job? = null
    private var loadedAt = 0L
    private var scheduled = false

    private fun blank(signedIn: Boolean) =
        State(signedIn, lastAccountId = preferences.getString(LAST_ACCOUNT, null))

    /** When the app opens or comes back. What was just read is not asked for again. */
    fun refresh() {
        if (!state.value.signedIn || loading?.isActive == true) return
        if (state.value.book == null || SystemClock.elapsedRealtime() - loadedAt > FRESH_MS) load()
    }

    fun signIn(user: String, password: String) = save {
        api.signIn(user, password)
        mutable.value = blank(signedIn = true)
        load()
    }

    fun signOut() = save {
        loading?.cancel()
        api.signOut()
        preferences.edit().clear().apply()
        scheduled = false
        mutable.value = blank(signedIn = false)
    }

    /** The month it asks for, or the one on screen. */
    fun load(month: Month? = null) {
        loading?.cancel()
        loading = viewModelScope.launch {
            mutable.update { it.copy(loading = true, loadError = null) }
            try {
                val user = state.value.user ?: api.user()
                val shown = month ?: state.value.book?.month ?: Month.of(LocalDate.now(), user.monthStart ?: 1)
                val book = read(shown)
                loadedAt = SystemClock.elapsedRealtime()
                mutable.update { it.copy(user = user, book = book, loading = false) }
                recordScheduled(shown)
            } catch (reason: ApiException) {
                if (!ended(reason)) mutable.update { it.copy(loading = false, loadError = reason.message) }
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
    private suspend fun recordScheduled(month: Month) {
        if (scheduled) return
        if (api.recordScheduled() > 0) {
            val book = read(month)
            mutable.update { it.copy(book = book) }
        }
        scheduled = true
    }

    fun loadHistory(pocketId: String) {
        viewModelScope.launch {
            try {
                val movements = api.pocketMovements(pocketId)
                mutable.update { it.copy(history = pocketId to movements) }
            } catch (reason: ApiException) {
                if (!ended(reason)) mutable.update { it.copy(loadError = reason.message) }
            }
        }
    }

    /** Changes something on the server and then reads everything again. */
    fun write(notice: String, onSaved: () -> Unit, action: suspend NuvoraApi.() -> Unit) = save {
        api.action()
        mutable.update { it.copy(notice = notice) }
        onSaved()
        load()
    }

    fun rememberAccount(id: String) {
        preferences.edit().putString(LAST_ACCOUNT, id).apply()
        mutable.update { it.copy(lastAccountId = id) }
    }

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

    private fun ended(reason: ApiException): Boolean {
        if (reason !is SignedOutException) return false
        mutable.value = blank(signedIn = false).copy(saveError = reason.message)
        return true
    }
}
