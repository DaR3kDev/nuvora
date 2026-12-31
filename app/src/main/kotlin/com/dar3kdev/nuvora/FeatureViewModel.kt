package com.dar3kdev.nuvora

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.dar3kdev.nuvora.data.ApiException
import com.dar3kdev.nuvora.data.NuvoraApi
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

/** What the ViewModel of a feature needs from the rest of the app. */
class AppLink(
    val api: NuvoraApi,
    val answers: Answers,
    /** Tells the rest of the app what was saved, for its balances. */
    val onChanged: (notice: String) -> Unit,
    /** Whether it was because the session ended, and then the app leaves. */
    val onRefused: (ApiException) -> Boolean,
    /** What could not be saved, when its form is no longer there to say it. */
    val onFailedLate: (reason: String) -> Unit,
)

data class FeatureState<T : Any>(
    /** Nothing until it is known. */
    val value: T? = null,
    /** It is of another day, because there is no connection. */
    val old: Boolean = false,
    val loadError: String? = null,
    val saving: Boolean = false,
    val saveError: String? = null,
)

/** Reads the answer of a question, if there is one, and saves changes, while its screen is open. */
abstract class FeatureViewModel<T : Any>(
    private val link: AppLink,
    private val question: Question<T>?,
    /** Whether the answer stays on the phone, to see it without a connection. */
    private val keep: Boolean = true,
    /** A form does not show what may have changed since: it would save it again. */
    forForm: Boolean = false,
) : ViewModel() {
    private val answers = link.answers
    private val mutable = MutableStateFlow(
        FeatureState(question?.takeIf { !forForm || answers.isFresh(it.key) }?.let { answers.known<T>(it.key) }),
    )
    val state = mutable.asStateFlow()
    private val tries = MutableStateFlow(0)

    init {
        if (question != null) viewModelScope.launch {
            combine(answers.version, tries) { _, _ -> }.collectLatest { load(question) }
        }
    }

    fun retry() = tries.update { it + 1 }

    private suspend fun load(question: Question<T>) {
        if (state.value.value != null && answers.isFresh(question.key)) {
            mutable.update { it.copy(value = answers.known(question.key)) }
            return
        }
        mutable.update { it.copy(loadError = null) }
        try {
            val (value, old) = answers.ask(question.key, question.type, keep, question.read)
            mutable.update { it.copy(value = value, old = old) }
        } catch (reason: ApiException) {
            if (!link.onRefused(reason)) mutable.update { it.copy(loadError = reason.message) }
        }
    }

    protected fun change(notice: String, onDone: () -> Unit, action: suspend NuvoraApi.() -> Unit) = change(onDone) {
        action()
        notice
    }

    /** With `action` telling what to say, when it depends on how it went. */
    protected fun change(onDone: () -> Unit, action: suspend NuvoraApi.() -> String) {
        if (state.value.saving) return
        viewModelScope.launch {
            mutable.update { it.copy(saving = true, saveError = null) }
            try {
                // Leaving the screen does not stop it: the server may have it already, and the balances change.
                withContext(NonCancellable) {
                    link.onChanged(link.api.action())
                }
                // Who already left has nowhere to go back from.
                ensureActive()
                onDone()
            } catch (reason: ApiException) {
                if (!link.onRefused(reason)) {
                    if (isActive) mutable.update { it.copy(saveError = reason.message) } else link.onFailedLate(reason.message.orEmpty())
                }
            } finally {
                mutable.update { it.copy(saving = false) }
            }
        }
    }
}
