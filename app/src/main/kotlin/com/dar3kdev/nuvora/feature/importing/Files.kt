package com.dar3kdev.nuvora.feature.importing

import android.content.ActivityNotFoundException
import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import com.dar3kdev.nuvora.ExportDraft
import com.dar3kdev.nuvora.ImportDraft
import com.dar3kdev.nuvora.data.Exported
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.Folded
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.MainButton
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Part
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.Column as Field
import com.dar3kdev.nuvora.domain.ImportChoices
import com.dar3kdev.nuvora.domain.ImportPlan
import com.dar3kdev.nuvora.domain.ImportedRow
import com.dar3kdev.nuvora.domain.MAX_FILE_BYTES
import com.dar3kdev.nuvora.domain.MAX_FILE_ROWS
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Table
import com.dar3kdev.nuvora.domain.decode
import com.dar3kdev.nuvora.domain.missingIn
import com.dar3kdev.nuvora.domain.readTable
import com.dar3kdev.nuvora.domain.rules.count
import com.dar3kdev.nuvora.domain.rules.formatDayOfMonth
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.domain.toMovements
import com.dar3kdev.nuvora.navigation.Screen
import java.io.IOException
import java.time.LocalDate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class ImportActions(
    val send: (List<ImportedRow>) -> Unit,
    val undo: () -> Unit,
    val say: (String) -> Unit,
)

private class BadFile(override val message: String) : Exception(message)

/** What the person picked, or why it cannot be used. */
private fun open(context: Context, file: Uri): Pair<String, Table> {
    val bytes = try {
        context.contentResolver.openInputStream(file)?.use { it.readNBytesUpTo(MAX_FILE_BYTES + 1) }
    } catch (_: IOException) {
        null
    } catch (_: RuntimeException) {
        // Each app that keeps files fails in its own way.
        null
    } ?: throw BadFile("No se pudo abrir el archivo. Inténtalo de nuevo.")
    if (bytes.size > MAX_FILE_BYTES) throw BadFile("El archivo es demasiado grande. Descárgalo por partes, mes a mes.")
    val table = readTable(decode(bytes))
        ?: throw BadFile("No es un archivo CSV. En Excel, guárdalo como «CSV» e inténtalo de nuevo.")
    if (table.rows.size > MAX_FILE_ROWS) throw BadFile("Tiene más de $MAX_FILE_ROWS filas. Descárgalo por partes, mes a mes.")
    val name = try {
        context.contentResolver.query(file, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
            if (it.moveToFirst()) it.getString(0) else null
        }
    } catch (_: RuntimeException) {
        null
    }
    return (name ?: "Tu archivo") to table
}

private fun save(context: Context, file: Uri, exported: Exported): Boolean = try {
    context.contentResolver.openOutputStream(file, "wt")?.use { it.write(exported.csv.toByteArray()) } != null
} catch (_: IOException) {
    false
} catch (_: RuntimeException) {
    false
}

/** Few phones have no app to choose files. */
private fun <T> ActivityResultLauncher<T>.launchOrSay(input: T, say: (String) -> Unit): Boolean = try {
    launch(input)
    true
} catch (_: ActivityNotFoundException) {
    say("Tu teléfono no tiene una app para elegir archivos.")
    false
}

private fun java.io.InputStream.readNBytesUpTo(limit: Int): ByteArray {
    val all = java.io.ByteArrayOutputStream()
    val part = ByteArray(16 * 1024)
    while (all.size() < limit) {
        val read = read(part, 0, minOf(part.size, limit - all.size()))
        if (read < 0) break
        all.write(part, 0, read)
    }
    return all.toByteArray()
}

@Composable
fun ImportScreen(
    draft: ImportDraft,
    accounts: List<Account>,
    categories: List<Category>,
    form: FormState,
    actions: ImportActions,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val picking = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { file ->
        if (file != null) {
            scope.launch {
                try {
                    val (name, table) = withContext(Dispatchers.IO) { open(context, file) }
                    draft.open(name, table)
                } catch (reason: BadFile) {
                    actions.say(reason.message)
                }
            }
        }
    }
    // Phones call a CSV by many names.
    val pick: () -> Unit = { picking.launchOrSay(arrayOf("*/*"), actions.say) }
    Page("Importar movimientos", onBack) {
        val table = draft.table
        val sent = draft.sent
        when {
            accounts.isEmpty() -> Empty(
                "Primero crea una cuenta", "Los movimientos del archivo tienen que quedar en alguna.", "Crear cuenta",
            ) { onOpen(Screen.AccountEditor()) }
            table == null -> {
                Text("Trae tus gastos e ingresos desde un archivo CSV de tu banco, de Excel o de otra app. Antes de guardar verás cómo quedan.")
                MainButton("Elegir archivo", enabled = true, onClick = pick)
            }
            sent != null -> {
                val (added, repeated) = draft.added.size to sent - draft.added.size
                Column {
                    Title(if (added == 0) "No había nada nuevo" else count(added, "movimiento importado", "movimientos importados"))
                    if (repeated > 0) Quiet(count(repeated, "ya estaba y no se repitió", "ya estaban y no se repitieron"))
                }
                if (form.error != null) ErrorText(form.error)
                MainButton("Listo", enabled = !form.saving, onClick = onBack)
                if (added > 0) {
                    SecondButton(if (form.saving) "Un momento…" else "Deshacer importación", enabled = !form.saving, onClick = actions.undo)
                }
            }
            else -> {
                // The one for everything else, if the person kept it.
                fun usual(type: MovementType) = categories
                    .find { it.type == type && Regex("^otr[oa]s?\\b", RegexOption.IGNORE_CASE).containsMatchIn(it.name) }?.id.orEmpty()
                val choices = draft.choices
                    ?: ImportChoices(accounts.singleOrNull()?.id.orEmpty(), usual(MovementType.Expense), usual(MovementType.Income))
                val plan = remember(table, draft.columns, choices, accounts, categories) {
                    toMovements(table, draft.columns, accounts, categories, choices)
                }
                Import(draft, table, plan, choices, accounts, categories, form, actions, pick)
            }
        }
    }
}

@Composable
private fun Import(
    draft: ImportDraft,
    table: Table,
    plan: ImportPlan,
    choices: ImportChoices,
    accounts: List<Account>,
    categories: List<Category>,
    form: FormState,
    actions: ImportActions,
    onPick: () -> Unit,
) {
    val rows = plan.rows
    fun total(type: MovementType) = rows.sumOf { if (it.type == type) it.amount else 0 }
    val (income, expense) = total(MovementType.Income) to total(MovementType.Expense)
    Column {
        Title(draft.name)
        Quiet(
            listOfNotNull(
                count(rows.size, "movimiento", "movimientos"),
                if (income > 0) "entran ${formatMoney(income)}" else null,
                if (expense > 0) "salen ${formatMoney(expense)}" else null,
            ).joinToString(", "),
        )
    }
    Folded("Columnas del archivo", "Revisa que cada una sea la correcta", open = Field.Date !in table.columns) {
        for (field in Field.entries) {
            Choices(field.label) {
                table.headers.forEachIndexed { index, header ->
                    Choice(header, draft.columns[field] == index) { draft.columns += field to index }
                }
                Choice("Ninguna", field !in draft.columns) { draft.columns -= field }
            }
        }
    }
    if (plan.isUnsigned && rows.isNotEmpty()) {
        Choices("¿Qué son estos valores?", "El archivo no lo dice") {
            Choice("Gastos", choices.unsigned == MovementType.Expense) { draft.choices = choices.copy(unsigned = MovementType.Expense) }
            Choice("Ingresos", choices.unsigned == MovementType.Income) { draft.choices = choices.copy(unsigned = MovementType.Income) }
        }
    }
    if (plan.needsAccount) {
        Choices("Cuenta") {
            for (one in accounts) Choice(one.name, one.id == choices.accountId) { draft.choices = choices.copy(accountId = one.id) }
        }
    }
    for (type in MovementType.entries) {
        if (type !in plan.uncategorized) continue
        val isExpense = type == MovementType.Expense
        Choices(
            if (isExpense) "Categoría de los gastos" else "Categoría de los ingresos",
            "Para los que no traen una de las tuyas. Puedes cambiarla después en cada uno.",
        ) {
            for (one in categories) {
                if (one.type != type) continue
                Choice(one.name, one.id == if (isExpense) choices.expenseCategoryId else choices.incomeCategoryId) {
                    draft.choices = if (isExpense) choices.copy(expenseCategoryId = one.id) else choices.copy(incomeCategoryId = one.id)
                }
            }
        }
    }
    Preview(plan, accounts, categories)
    Quiet("El saldo de tus cuentas cambia con estos movimientos. Los ingresos no se reparten en tus cajitas.")
    val missing = missingIn(plan, draft.columns, choices)
    if (missing != null) Quiet("$missing.")
    if (form.error != null) ErrorText(form.error)
    MainButton(
        if (form.saving) "Importando…" else "Importar ${count(rows.size, "movimiento", "movimientos")}",
        enabled = !form.saving && missing == null,
    ) { actions.send(rows) }
    if (draft.isHalfDone && !form.saving) {
        Quiet("${count(draft.added.size, "movimiento ya quedó guardado", "movimientos ya quedaron guardados")}. Toca Importar para seguir con el resto.")
        SecondButton("Deshacer lo importado", onClick = actions.undo)
    } else SecondButton("Elegir otro archivo", enabled = !form.saving, onClick = onPick)
}

private const val SHOWN = 5

/** How the first rows would look, and why others are left out. */
@Composable
private fun Preview(plan: ImportPlan, accounts: List<Account>, categories: List<Category>) {
    val today = "${LocalDate.now()}"
    if (plan.rows.isNotEmpty()) {
        Part("Así quedarían") {
            CardBox {
                for (row in plan.rows.take(SHOWN)) {
                    val category = categories.find { it.id == row.categoryId }?.name
                    val income = row.type == MovementType.Income
                    MoneyRow(
                        row.note.ifEmpty { category ?: "Sin categoría" },
                        (if (income) "+ " else "") + formatMoney(row.amount),
                        detail = listOfNotNull(
                            formatDayOfMonth(row.date, today), category, accounts.find { it.id == row.accountId }?.name,
                        ).joinToString(", "),
                        amountColor = if (income) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.onSurface,
                    )
                }
            }
            if (plan.rows.size > SHOWN) Quiet("Y ${plan.rows.size - SHOWN} más.")
        }
    }
    if (plan.skipped.isNotEmpty()) {
        Part("No se importan") {
            for ((reason, total) in plan.skipped) Quiet("${count(total, "fila", "filas")}: ${reason.replaceFirstChar(Char::lowercase)}")
        }
    }
}

@Composable
fun ExportScreen(draft: ExportDraft, form: FormState, onAsk: () -> Unit, say: (String) -> Unit, onBack: () -> Unit) {
    val context = LocalContext.current
    // Android can close the app while the person chooses: then it is asked for again.
    var choosing by rememberSaveable { mutableStateOf(false) }
    var target by rememberSaveable { mutableStateOf<Uri?>(null) }
    val saving = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { file ->
        choosing = false
        target = file
        if (file == null) draft.ready = null
        else if (draft.ready == null) onAsk()
    }
    val ready = draft.ready
    LaunchedEffect(ready, target) {
        if (ready == null || choosing) return@LaunchedEffect
        val file = target
        if (file == null && ready.count > 0) {
            choosing = true
            if (!saving.launchOrSay("nuvora-${LocalDate.now()}.csv", say)) {
                choosing = false
                draft.ready = null
            }
            return@LaunchedEffect
        }
        say(
            when {
                file == null || ready.count == 0 -> "Todavía no tienes movimientos para descargar"
                withContext(Dispatchers.IO) { save(context, file, ready) } ->
                    "Archivo listo, con ${count(ready.count, "movimiento", "movimientos")}"
                else -> "No se pudo guardar el archivo. Inténtalo de nuevo."
            },
        )
        target = null
        draft.ready = null
    }
    Page("Descargar datos", onBack) {
        Text(
            "Crea un archivo con todos tus ingresos, gastos, transferencias, deudas y movimientos de cajitas. Se abre en Excel " +
                "o en Hojas de cálculo de Google.",
        )
        if (form.error != null) ErrorText(form.error)
        MainButton(if (form.saving) "Un momento…" else "Descargar", enabled = !form.saving, onClick = onAsk)
        Quiet("El archivo no tiene contraseña: guárdalo donde solo tú puedas verlo.")
    }
}
