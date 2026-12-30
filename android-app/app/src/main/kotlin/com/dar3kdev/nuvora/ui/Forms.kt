package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.core.Record
import com.dar3kdev.nuvora.rules.formatDay
import com.dar3kdev.nuvora.rules.formatDayOfMonth
import com.dar3kdev.nuvora.rules.readMoney
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import java.util.UUID

data class FormState(val saving: Boolean = false, val error: String? = null)

/** What to ask before deleting, and how. */
class Deletion(val title: String, val detail: String?, val run: () -> Unit)

private const val MAX_AMOUNT = 999_999_999_999L

/** Chosen once: pressing "Guardar" again after a lost connection saves it only once. */
@Composable
fun rememberRecord(id: String?): Record {
    val chosen = rememberSaveable { id ?: UUID.randomUUID().toString() }
    return Record(chosen, isNew = id == null)
}

/** What to know about everything in a screen, such as how old it is. */
val LocalNote = compositionLocalOf<String?> { null }

/** A screen over the sections: its name, how to go back, and what it has. */
@Composable
fun Page(
    title: String,
    onBack: () -> Unit,
    actions: @Composable () -> Unit = {},
    footer: (@Composable ColumnScope.() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(Modifier.safeDrawingPadding().imePadding()) {
        Row(Modifier.padding(horizontal = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            SymbolButton(Icons.Back, "Volver", onClick = onBack)
            Title(title, Modifier.weight(1f))
            actions()
        }
        Column(
            Modifier.weight(1f).verticalScroll(rememberScrollState())
                .padding(horizontal = Margin, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(24.dp),
        ) {
            LocalNote.current?.let { Quiet(it) }
            content()
        }
        if (footer != null) {
            Column(Modifier.padding(horizontal = Margin, vertical = 12.dp), Arrangement.spacedBy(8.dp), content = footer)
        }
    }
}

/** `problem` is what is still missing. It is only said after trying to save. */
@Composable
fun FormPage(
    title: String,
    form: FormState,
    problem: String?,
    onSave: () -> Unit,
    onBack: () -> Unit,
    saveLabel: String = "Guardar",
    deletion: Deletion? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    var tried by rememberSaveable { mutableStateOf(false) }
    var asking by remember { mutableStateOf(false) }
    Page(
        title,
        onBack,
        actions = {
            if (deletion != null) {
                SymbolButton(Icons.Trash, "Eliminar", enabled = !form.saving) { asking = true }
            }
        },
        footer = {
            val message = form.error ?: problem.takeIf { tried }
            if (message != null) ErrorText(message)
            MainButton(if (form.saving) "Guardando…" else saveLabel, enabled = !form.saving) {
                tried = true
                if (problem == null) onSave()
            }
        },
        content = content,
    )
    if (asking && deletion != null) {
        Confirm(deletion.title, deletion.detail, "Eliminar", { asking = false }, deletion.run)
    }
}

/** Whole pesos. It is written with its dots. */
@Composable
fun MoneyField(
    label: String,
    amount: Long,
    onChange: (Long) -> Unit,
    hint: String? = null,
    large: Boolean = false,
    focused: Boolean = false,
) {
    val focus = remember { FocusRequester() }
    if (focused) LaunchedEffect(Unit) { focus.requestFocus() }
    OutlinedTextField(
        value = if (amount == 0L) "" else "$amount",
        onValueChange = { text -> readMoney(text).let { if (it <= MAX_AMOUNT) onChange(it) } },
        label = { Text(label) },
        prefix = { Text("$ ") },
        supportingText = hint?.let { { Text(it) } },
        singleLine = true,
        shape = ControlShape,
        textStyle = MaterialTheme.typography.run { if (large) headlineMedium else bodyLarge },
        visualTransformation = GroupedDigits,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
        modifier = Modifier.fillMaxWidth().focusRequester(focus),
    )
}

@Composable
fun TextField(
    label: String,
    text: String,
    onChange: (String) -> Unit,
    max: Int,
    hint: String? = null,
    number: Boolean = false,
    decimal: Boolean = false,
    capitals: Boolean = false,
    focused: Boolean = false,
) {
    val focus = remember { FocusRequester() }
    if (focused) LaunchedEffect(Unit) { focus.requestFocus() }
    OutlinedTextField(
        value = text,
        onValueChange = { next ->
            if (next.codePointCount(0, next.length) <= max && (!number || next.all(Char::isDigit))) onChange(next)
        },
        label = { Text(label) },
        supportingText = hint?.let { { Text(it) } },
        singleLine = true,
        shape = ControlShape,
        keyboardOptions = KeyboardOptions(
            capitalization = if (capitals) KeyboardCapitalization.Characters else KeyboardCapitalization.Sentences,
            keyboardType = if (number) KeyboardType.Number else if (decimal) KeyboardType.Decimal else KeyboardType.Text,
        ),
        modifier = Modifier.fillMaxWidth().focusRequester(focus),
    )
}

@Composable
fun NoteField(note: String, onChange: (String) -> Unit) = TextField("Nota (opcional)", note, onChange, max = 120)

/** Several to choose from, one next to the other. */
@Composable
fun Choices(label: String, hint: String? = null, choices: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Quiet(label)
        FlowRow(
            Modifier.selectableGroup(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) { choices() }
        if (hint != null) Quiet(hint)
    }
}

/** `near` are the most usual ones. Any other day comes from a calendar. */
@Composable
fun DateField(
    date: String,
    label: String = "Fecha",
    near: List<Pair<String, String>> = lastDays(),
    onChange: (String) -> Unit,
) {
    var asking by rememberSaveable { mutableStateOf(false) }
    Choices(label) {
        for ((day, name) in near) Choice(name, day == date) { onChange(day) }
        val other = near.none { it.first == date }
        Choice(if (other) formatDay(date, "${LocalDate.now()}") else "Otra fecha", other) { asking = true }
    }
    if (asking) Calendar(date, { asking = false }, onChange)
}

private fun lastDays() = LocalDate.now().let { listOf("$it" to "Hoy", "${it.minusDays(1)}" to "Ayer") }

/** For what is still to come. */
fun nextDays() = LocalDate.now().let { listOf("$it" to "Hoy", "${it.plusDays(1)}" to "Mañana") }

@Composable
fun OptionalDateField(label: String, date: String?, none: String = "Sin fecha", onChange: (String?) -> Unit) {
    var asking by rememberSaveable { mutableStateOf(false) }
    val today = "${LocalDate.now()}"
    Choices(label) {
        Choice(none, date == null) { onChange(null) }
        Choice(date?.let { formatDayOfMonth(it, today) } ?: "Elegir fecha", date != null) { asking = true }
    }
    if (asking) Calendar(date ?: today, { asking = false }, onChange)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Calendar(date: String, onDismiss: () -> Unit, onChoose: (String) -> Unit) {
    val chosen = rememberDatePickerState(
        LocalDate.parse(date).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli(),
        yearRange = 2000..2099,
    )
    DatePickerDialog(
        onDismissRequest = onDismiss,
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancelar") } },
        confirmButton = {
            TextButton(
                onClick = {
                    onDismiss()
                    chosen.selectedDateMillis?.let {
                        onChoose("${Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate()}")
                    }
                },
            ) { Text("Elegir") }
        },
    ) { DatePicker(chosen) }
}
