package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.core.AccountType
import com.dar3kdev.nuvora.core.Budget
import com.dar3kdev.nuvora.core.Category
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.MovementType
import com.dar3kdev.nuvora.core.PartKind
import com.dar3kdev.nuvora.core.SalaryMonth
import com.dar3kdev.nuvora.core.Transaction
import com.dar3kdev.nuvora.core.TransactionInput
import com.dar3kdev.nuvora.core.TransferInput
import com.dar3kdev.nuvora.core.Waiting
import com.dar3kdev.nuvora.rules.checkMovement
import com.dar3kdev.nuvora.rules.checkTransfer
import com.dar3kdev.nuvora.rules.formatMoney
import java.time.LocalDate

private val installmentChoices = listOf(1, 2, 3, 6, 12, 24, 36)

/** An expense, an income or a transfer, new or to correct. */
@Composable
fun MovementEditor(
    screen: Screen.Movement,
    book: Book,
    usualAccountIds: List<String>,
    form: FormState,
    write: Write,
    create: Create,
    onAccountUsed: (String) -> Unit,
    onBack: () -> Unit,
    /** What limits the expenses of a month. */
    limits: @Composable (day: String) -> Limits = { Limits() },
    /** After writing a new one. */
    onCreated: (Kind) -> Unit = { onBack() },
) {
    // As they were when it opened: reading them again after saving must not change the form.
    val saved = remember { book.transactions.find { it.id == screen.id } }
    val savedTransfer = remember { book.transfers.find { it.id == screen.id } }
    if (screen.id != null && saved == null && savedTransfer == null) {
        Page("Movimiento", onBack) { Empty("Ese movimiento ya no está", "Vuelve a la lista de movimientos.") }
        return
    }
    val record = rememberRecord(screen.id)
    val open = book.openAccounts
    val before = saved ?: savedTransfer
    val savedKind = when (saved?.type) {
        MovementType.Expense -> Kind.Expense
        MovementType.Income -> Kind.Income
        null -> if (savedTransfer != null) Kind.Transfer else screen.kind
    }
    var kind by rememberSaveable { mutableStateOf(savedKind) }
    var amount by rememberSaveable { mutableLongStateOf(before?.amount ?: 0) }
    var categoryId by rememberSaveable { mutableStateOf(saved?.categoryId.orEmpty()) }
    var accountId by rememberSaveable { mutableStateOf(saved?.accountId ?: usualAccount(open, usualAccountIds)) }
    var installments by rememberSaveable { mutableIntStateOf(saved?.installments ?: 1) }
    var fromId by rememberSaveable {
        mutableStateOf(savedTransfer?.fromAccountId ?: onlyOther(open.map { it.id }, screen.accountId.orEmpty()))
    }
    var toId by rememberSaveable { mutableStateOf(savedTransfer?.toAccountId ?: screen.accountId.orEmpty()) }
    var date by rememberSaveable { mutableStateOf(before?.date ?: "${LocalDate.now()}") }
    var note by rememberSaveable { mutableStateOf(before?.note.orEmpty()) }

    // An archived one is still the one of its movement.
    val used = setOfNotNull(saved?.accountId, savedTransfer?.fromAccountId, savedTransfer?.toAccountId)
    val accounts = book.accounts.filter { !it.archived || it.id in used }
    val type = if (kind == Kind.Income) MovementType.Income else MovementType.Expense
    val withCard = kind == Kind.Expense && accounts.any { it.id == accountId && it.type == AccountType.Card }
    val problem =
        if (kind == Kind.Transfer) checkTransfer(amount, fromId, toId, date, note)
        else checkMovement(amount, categoryId, accountId, date, note)

    fun save() {
        if (kind == Kind.Transfer) {
            val input = TransferInput(amount, fromId, toId, date, note.trim())
            val said = "Transferencia guardada"
            if (record.isNew) {
                create(said, { onCreated(kind) }, Waiting(record.id, input.note.ifEmpty { "Transferencia" }, transfer = input))
            } else {
                write(said, onBack) { save(record, input) }
            }
        } else {
            onAccountUsed(accountId)
            val input = TransactionInput(
                type, amount, categoryId, accountId, date, note.trim(), if (withCard) installments else 1,
            )
            val said = if (type == MovementType.Income) "Ingreso guardado" else "Gasto guardado"
            if (record.isNew) {
                val title = input.note.ifEmpty { book.categories.find { it.id == categoryId }?.name.orEmpty() }
                create(said, { onCreated(kind) }, Waiting(record.id, title, transaction = input))
            } else {
                write(said, onBack) { save(record, input) }
            }
        }
    }

    val deletion = if (record.isNew) null else when (savedKind) {
        Kind.Transfer -> Deletion("¿Eliminar esta transferencia?", "El saldo de las dos cuentas se corrige solo.") {
            write("Transferencia eliminada", onBack) { deleteTransfer(record.id) }
        }
        Kind.Income -> Deletion("¿Eliminar este ingreso?", "El saldo de la cuenta se corrige solo.") {
            write("Ingreso eliminado", onBack) { deleteTransaction(record.id) }
        }
        Kind.Expense -> Deletion("¿Eliminar este gasto?", "El saldo de la cuenta se corrige solo.") {
            write("Gasto eliminado", onBack) { deleteTransaction(record.id) }
        }
    }

    FormPage(
        if (record.isNew) "Nuevo movimiento" else "Editar movimiento",
        form, problem, ::save, onBack,
        saveLabel = if (record.isNew && kind == Kind.Transfer) "Transferir" else "Guardar",
        deletion = deletion,
    ) {
        MoneyField("Valor", amount, { amount = it }, large = true, focused = record.isNew)
        if (savedTransfer == null) {
            // A saved income or expense cannot become a transfer, which is another record.
            val kinds = if (saved != null || open.size < 2) listOf(Kind.Expense, Kind.Income) else Kind.entries
            Segments(kinds, kind, Kind::label) {
                if ((it == Kind.Income) != (kind == Kind.Income)) categoryId = ""
                kind = it
            }
        }
        if (kind == Kind.Transfer) {
            val from = accounts.find { it.id == fromId }
            Choices("Desde", from?.let { "Tiene ${formatMoney(it.available)} fuera de cajitas." }) {
                for (one in accounts) {
                    Choice(one.name, one.id == fromId) {
                        fromId = one.id
                        val other = onlyOther(accounts.map { it.id }, one.id)
                        if (other.isNotEmpty()) toId = other else if (toId == one.id) toId = ""
                    }
                }
            }
            Choices("Hacia") {
                for (one in accounts) if (one.id != fromId) Choice(one.name, one.id == toId) { toId = one.id }
            }
        } else {
            val frequent = remember { frequentExpenses(book.transactions) }
            if (record.isNew && kind == Kind.Expense && frequent.isNotEmpty()) {
                Choices("Lo de siempre") {
                    for (one in frequent) {
                        val same = amount == one.amount && categoryId == one.categoryId && note == one.note
                        Choice("${one.note.ifEmpty { one.categoryName }}, ${money(one.amount)}", same) {
                            amount = one.amount
                            categoryId = one.categoryId
                            accountId = one.accountId
                            note = one.note
                            installments = 1
                        }
                    }
                }
            }
            val usual = categoriesFor(book, type)
            CategoryGrid(usual, categoryId) { categoryId = it }
            if (kind == Kind.Expense && categoryId.isNotEmpty()) {
                Hints(limits(date), limits(saved?.date ?: date), saved, book.categories, categoryId, amount)
            }
            Choices("Cuenta") {
                for (one in accounts) Choice(one.name, one.id == accountId) { accountId = one.id }
            }
            if (withCard) {
                val counts = (installmentChoices + installments).distinct().sorted()
                val each = if (installments > 1 && amount > 0) {
                    "Cerca de ${formatMoney(amount / installments)} al mes, sin intereses."
                } else null
                Choices("Cuotas", each) {
                    for (count in counts) Choice("$count", count == installments) { installments = count }
                }
            }
        }
        DateField(date) { date = it }
        NoteField(note) { note = it }
    }
}

/** With two accounts, the one that is not the chosen one. */
private fun onlyOther(ids: List<String>, chosen: String): String =
    if (chosen.isEmpty()) "" else ids.filter { it != chosen }.singleOrNull().orEmpty()

/** The most used of the month go first, unless the person prefers them by name. */
@Composable
fun categoriesFor(book: Book, type: MovementType): List<Category> {
    val byName = LocalPreferences.current.categoriesByName
    // They do not change place while a form is open.
    return remember(type, byName) {
        val own = book.categories.filter { it.type == type }
        val uses = book.transactions.groupingBy { it.categoryId }.eachCount()
        if (byName) own else own.sortedByDescending { uses[it.id] ?: 0 }
    }
}

class Limits(val month: Month? = null, val budgets: List<Budget> = emptyList(), val salary: SalaryMonth? = null)

/** What an expense leaves in its budget and in its part of the salary, before saving it. */
@Composable
private fun Hints(limits: Limits, before: Limits, saved: Transaction?, categories: List<Category>, categoryId: String, amount: Long) {
    // The saved amount is already counted. It is being replaced, not added.
    val counted = saved?.amount?.takeIf { saved.type == MovementType.Expense && limits.month == before.month } ?: 0
    fun partOf(id: String?) = categories.find { it.id == id }?.salaryPartId
    val part = limits.salary?.takeIf { it.total > 0 }?.parts?.find { it.id == partOf(categoryId) }
    if (part != null) {
        val left = part.left + (if (partOf(saved?.categoryId) == part.id) counted else 0) - amount
        val text = when {
            part.kind == PartKind.Save ->
                if (left > 0) "te faltarían ${formatMoney(left)} este mes para tu meta." else "con esto cumples la meta del mes."
            left < 0 -> "te pasarías por ${formatMoney(-left)} de los ${formatMoney(part.assigned)} del mes."
            else -> "te quedarían ${formatMoney(left)} de ${formatMoney(part.assigned)} del mes."
        }
        Hint("${part.name}: $text", left < 0 && part.kind == PartKind.Spend)
    }
    val budget = limits.budgets.find { it.id == categoryId } ?: return
    val next = budget.copy(spent = budget.spent - (if (saved?.categoryId == categoryId) counted else 0) + amount)
    val text = if (next.exceeded) "te pasarías por ${money(-next.left)}"
    else "te quedarían ${money(next.left)}" + if (next.near) ", ya cerca del tope" else ""
    Hint("Presupuesto de ${budget.name}: $text", next.exceeded)
}

@Composable
private fun Hint(text: String, alert: Boolean) = Text(
    text,
    color = MaterialTheme.colorScheme.run { if (alert) error else onSurfaceVariant },
    style = MaterialTheme.typography.bodyMedium,
)

@Composable
fun <T> Segments(options: List<T>, chosen: T, label: (T) -> String, onChoose: (T) -> Unit) {
    val colors = MaterialTheme.colorScheme
    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
        options.forEachIndexed { index, option ->
            SegmentedButton(
                selected = option == chosen,
                onClick = { onChoose(option) },
                shape = SegmentedButtonDefaults.itemShape(index, options.size, ControlShape),
                colors = SegmentedButtonDefaults.colors(
                    activeContainerColor = colors.onSurface,
                    activeContentColor = colors.background,
                    inactiveContainerColor = colors.surface,
                    activeBorderColor = colors.outline,
                    inactiveBorderColor = colors.outline,
                ),
                icon = {},
            ) { Text(label(option), maxLines = 1, overflow = TextOverflow.Ellipsis) }
        }
    }
}

@Composable
fun CategoryGrid(categories: List<Category>, chosen: String, onChoose: (String) -> Unit) {
    Column(Modifier.selectableGroup(), Arrangement.spacedBy(8.dp)) {
        Quiet("Categoría")
        for (row in categories.chunked(3)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                for (one in row) CategoryTile(one, one.id == chosen, Modifier.weight(1f)) { onChoose(one.id) }
                repeat(3 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun CategoryTile(category: Category, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Surface(
        shape = ControlShape,
        color = colors.surface,
        border = if (selected) BorderStroke(1.5.dp, colors.onSurface) else null,
        modifier = modifier.clip(ControlShape)
            .selectable(selected = selected, role = Role.RadioButton, onClick = onClick),
    ) {
        Column(
            Modifier.heightIn(min = 76.dp).padding(horizontal = 6.dp, vertical = 10.dp),
            Arrangement.spacedBy(6.dp, Alignment.CenterVertically),
            Alignment.CenterHorizontally,
        ) {
            Symbol(categoryIcon(category.icon), if (selected) colors.onSurface else colors.onSurfaceVariant)
            Text(
                category.name,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                textAlign = TextAlign.Center,
                style = MaterialTheme.typography.bodyMedium,
            )
        }
    }
}
