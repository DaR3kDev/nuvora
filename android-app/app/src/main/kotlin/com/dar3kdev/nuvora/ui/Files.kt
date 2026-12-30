package com.dar3kdev.nuvora.ui

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import com.dar3kdev.nuvora.core.Account
import com.dar3kdev.nuvora.core.Category
import com.dar3kdev.nuvora.core.Column as Field
import com.dar3kdev.nuvora.core.Columns
import com.dar3kdev.nuvora.core.Exported
import com.dar3kdev.nuvora.core.ImportChoices
import com.dar3kdev.nuvora.core.ImportPlan
import com.dar3kdev.nuvora.core.ImportedRow
import com.dar3kdev.nuvora.core.MAX_FILE_BYTES
import com.dar3kdev.nuvora.core.MAX_FILE_ROWS
import com.dar3kdev.nuvora.core.MovementType
import com.dar3kdev.nuvora.core.Table
import com.dar3kdev.nuvora.core.decode
import com.dar3kdev.nuvora.core.missingIn
import com.dar3kdev.nuvora.core.readTable
import com.dar3kdev.nuvora.core.toMovements
import com.dar3kdev.nuvora.rules.formatDayOfMonth
import com.dar3kdev.nuvora.rules.formatMoney
import java.io.IOException
import java.time.LocalDate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** The file that is being imported. It is kept while the phone turns, and forgotten on leaving. */
class ImportDraft {
    var name by mutableStateOf("")
        private set
    var table by mutableStateOf<Table?>(null)
        private set
    var columns by mutableStateOf<Columns>(emptyMap())
    var choices by mutableStateOf<ImportChoices?>(null)

    /** How many were in the file, once they are saved. */
    var sent by mutableStateOf<Int?>(null)

    /** The new ones. They last if the connection is lost halfway: the button sends the rest. */
    var added by mutableStateOf(emptyList<String>())

    fun open(name: String, table: Table) {
        this.name = name
        this.table = table
        columns = table.columns
        sent = null
        added = emptyList()
    }
}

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
    } catch (_: SecurityException) {
        null
    } ?: throw BadFile("No se pudo abrir el archivo. Inténtalo de nuevo.")
    if (bytes.size > MAX_FILE_BYTES) throw BadFile("El archivo es demasiado grande. Descárgalo por partes, mes a mes.")
    val table = readTable(decode(bytes))
        ?: throw BadFile("No es un archivo CSV. En Excel, guárdalo como «CSV» e inténtalo de nuevo.")
    if (table.rows.size > MAX_FILE_ROWS) throw BadFile("Tiene más de $MAX_FILE_ROWS filas. Descárgalo por partes, mes a mes.")
    val name = context.contentResolver.query(file, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
        if (it.moveToFirst()) it.getString(0) else null
    }
    return (name ?: "Tu archivo") to table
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
    val pick = { picking.launch(arrayOf("*/*")) }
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
                Import(draft, table, plan, choices, accounts, categories, form, actions.send, pick)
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
    onSend: (List<ImportedRow>) -> Unit,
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
    ) { onSend(rows) }
    SecondButton("Elegir otro archivo", enabled = !form.saving, onClick = onPick)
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
fun ExportScreen(form: FormState, onAsk: ((Exported) -> Unit) -> Unit, say: (String) -> Unit, onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var ready by remember { mutableStateOf<Exported?>(null) }
    val saving = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { file ->
        val exported = ready
        ready = null
        if (file != null && exported != null) {
            scope.launch {
                val saved = withContext(Dispatchers.IO) {
                    try {
                        context.contentResolver.openOutputStream(file, "wt")?.use { it.write(exported.csv.toByteArray()) } != null
                    } catch (_: IOException) {
                        false
                    }
                }
                say(
                    if (saved) "Archivo listo, con ${count(exported.count, "movimiento", "movimientos")}"
                    else "No se pudo guardar el archivo. Inténtalo de nuevo.",
                )
            }
        }
    }
    Page("Descargar datos", onBack) {
        Text(
            "Crea un archivo con todos tus ingresos, gastos, transferencias, deudas y movimientos de cajitas. Se abre en Excel " +
                "o en Hojas de cálculo de Google.",
        )
        if (form.error != null) ErrorText(form.error)
        MainButton(if (form.saving) "Un momento…" else "Descargar", enabled = !form.saving) {
            onAsk {
                if (it.count == 0) say("Todavía no tienes movimientos para descargar")
                else {
                    ready = it
                    saving.launch("nuvora-${LocalDate.now()}.csv")
                }
            }
        }
        Quiet("El archivo no tiene contraseña: guárdalo donde solo tú puedas verlo.")
    }
}
