package com.dar3kdev.nuvora.feature.debts

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.dar3kdev.nuvora.Answers
import com.dar3kdev.nuvora.Questions
import com.dar3kdev.nuvora.data.ApiException
import com.dar3kdev.nuvora.data.NuvoraApi
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.DebtInput
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.PaymentInput
import com.dar3kdev.nuvora.domain.rules.formatMoney
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

data class DebtsState(
    /** Nothing until they are known. */
    val debts: List<Debt>? = null,
    /** They are of another day, because there is no connection. */
    val old: Boolean = false,
    val loadError: String? = null,
    val saving: Boolean = false,
    val saveError: String? = null,
)

/** The debts, while one of their screens is open. With `forForm`, what may have changed since is not shown. */
class DebtsViewModel(
    private val api: NuvoraApi,
    private val answers: Answers,
    forForm: Boolean,
    /** Tells the rest of the app what was saved, for its balances. */
    private val onChanged: (notice: String) -> Unit,
    /** Whether it was because the session ended, and then the app leaves. */
    private val onRefused: (ApiException) -> Boolean,
    /** What could not be saved, when its form is no longer there to say it. */
    private val onFailedLate: (reason: String) -> Unit,
) : ViewModel() {
    private val question = Questions.debts
    private val mutable = MutableStateFlow(
        DebtsState(if (forForm && !answers.isFresh(question.key)) null else answers.known(question.key)),
    )
    val state = mutable.asStateFlow()
    private val tries = MutableStateFlow(0)

    init {
        viewModelScope.launch {
            combine(answers.version, tries) { _, _ -> }.collectLatest { load() }
        }
    }

    fun retry() = tries.update { it + 1 }

    private suspend fun load() {
        if (state.value.debts != null && answers.isFresh(question.key)) {
            mutable.update { it.copy(debts = answers.known(question.key)) }
            return
        }
        mutable.update { it.copy(loadError = null) }
        try {
            val (debts, old) = answers.ask(question.key, question.type, keep = true, question.read)
            mutable.update { it.copy(debts = debts, old = old) }
        } catch (reason: ApiException) {
            if (!onRefused(reason)) mutable.update { it.copy(loadError = reason.message) }
        }
    }

    fun save(record: Record, input: DebtInput, onSaved: () -> Unit) {
        val said = if (input.kind == DebtKind.Owe) "Deuda guardada" else "Préstamo guardado"
        change("$said: ${formatMoney(input.amount)}, ${input.person}", onSaved) { save(record, input) }
    }

    fun delete(id: String, onDeleted: () -> Unit) = change("Deuda eliminada", onDeleted) { deleteDebt(id) }

    fun save(debt: Debt, record: Record, input: PaymentInput, onSaved: () -> Unit) =
        change(if (input.amount == debt.leftWithout(record.id)) "Deuda pagada" else "Abono guardado", onSaved) {
            save(debt.id, record, input)
        }

    fun deletePayment(debtId: String, id: String, onDeleted: () -> Unit) =
        change("Abono eliminado", onDeleted) { deletePayment(debtId, id) }

    private fun change(notice: String, onDone: () -> Unit, action: suspend NuvoraApi.() -> Unit) {
        if (state.value.saving) return
        viewModelScope.launch {
            mutable.update { it.copy(saving = true, saveError = null) }
            try {
                // Leaving the screen does not stop it: the server may have it already, and the balances change.
                withContext(NonCancellable) {
                    api.action()
                    onChanged(notice)
                }
                // Who already left has nowhere to go back from.
                ensureActive()
                onDone()
            } catch (reason: ApiException) {
                if (!onRefused(reason)) {
                    if (isActive) mutable.update { it.copy(saveError = reason.message) } else onFailedLate(reason.message.orEmpty())
                }
            } finally {
                mutable.update { it.copy(saving = false) }
            }
        }
    }
}
