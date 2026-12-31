package com.dar3kdev.nuvora.feature.shared

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.FeatureState
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.Question
import com.dar3kdev.nuvora.data.ApiException
import com.dar3kdev.nuvora.data.NuvoraApi
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Loading
import com.dar3kdev.nuvora.design.LocalNote
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.SecondButton
import kotlinx.serialization.KSerializer
import kotlinx.serialization.serializer

/** An answer of the server, or why there is none. Without both, it is on its way. */
class Asked<T : Any>(val value: T?, val error: String? = null, val old: Boolean = false, val retry: () -> Unit = {})

fun <T : Any> FeatureState<T>.asked(retry: () -> Unit) = Asked(value, loadError, old, retry)

val FeatureState<*>.form get() = FormState(saving, saveError)

/** With `forForm`, an answer that may have changed since is not shown: a form would save it again. */
@Composable
inline fun <reified T : Any> NuvoraViewModel.ask(
    key: String,
    forForm: Boolean = false,
    keep: Boolean = true,
    noinline read: suspend NuvoraApi.() -> T,
): Asked<T> = ask(key, serializer<T>(), forForm, keep, read)

@Composable
fun <T : Any> NuvoraViewModel.ask(question: Question<T>, forForm: Boolean = false): Asked<T> =
    ask(question.key, question.type, forForm, keep = true, question.read)

@Composable
fun <T : Any> NuvoraViewModel.ask(
    key: String,
    type: KSerializer<T>,
    forForm: Boolean,
    keep: Boolean,
    read: suspend NuvoraApi.() -> T,
): Asked<T> {
    var value by remember(key) {
        mutableStateOf(if (forForm && !answers.isFresh(key)) null else answers.known<T>(key))
    }
    var error by remember(key) { mutableStateOf<String?>(null) }
    var old by remember(key) { mutableStateOf(false) }
    var tries by remember(key) { mutableIntStateOf(0) }
    val version by answers.version.collectAsState()
    LaunchedEffect(key, version, tries) {
        if (value != null && answers.isFresh(key)) {
            value = answers.known(key)
            return@LaunchedEffect
        }
        error = null
        try {
            val (answer, isOld) = answers.ask(key, type, keep, read)
            value = answer
            old = isOld
        } catch (reason: ApiException) {
            if (!ended(reason)) error = reason.message
        }
    }
    return Asked(value, error, old) { tries++ }
}

/** The screen of an answer, or the one that waits for it. */
@Composable
fun <T : Any> Loaded(asked: Asked<T>, title: String, onBack: () -> Unit, content: @Composable (T) -> Unit) {
    val value = asked.value
    if (value == null) {
        Page(title, onBack) { Missing(asked) }
        return
    }
    val note = if (asked.old) "Sin conexión. Esto es de la última vez que lo abriste." else LocalNote.current
    CompositionLocalProvider(LocalNote provides note) { content(value) }
}

/** Why there is no answer yet. */
@Composable
fun Missing(asked: Asked<*>) {
    if (asked.error == null) Loading()
    else {
        ErrorText(asked.error)
        SecondButton("Reintentar", onClick = asked.retry)
    }
}
