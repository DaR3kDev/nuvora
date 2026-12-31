package com.dar3kdev.nuvora.feature.movements

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.data.Waiting
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.DateField
import com.dar3kdev.nuvora.design.Deletion
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.MoneyField
import com.dar3kdev.nuvora.design.NoteField
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Segments
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.PartKind
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.domain.Transaction
import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.domain.TransferInput
import com.dar3kdev.nuvora.domain.rules.checkMovement
import com.dar3kdev.nuvora.domain.rules.checkTransfer
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.feature.shared.CategoryGrid
import com.dar3kdev.nuvora.feature.shared.Create
import com.dar3kdev.nuvora.feature.shared.NoAccounts
import com.dar3kdev.nuvora.feature.shared.Write
import com.dar3kdev.nuvora.feature.shared.categoriesFor
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.feature.shared.rememberRecord
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate

private val installmentChoices = listOf(1, 2, 3, 6, 12, 18, 24, 36, 48)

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
    /** Of the month before, to know what is usual also on the first days. */
    earlier: List<Transaction> = emptyList(),
    onOpen: (Screen) -> Unit = {},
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
    if (record.isNew && open.isEmpty()) {
        Page("Nuevo movimiento", onBack) { NoAccounts(onOpen = onOpen) }
        return
    }
    val recent = remember { (book.transactions + earlier).distinctBy(Transaction::id) }
    val before = saved ?: savedTransfer
    val savedKind = when (saved?.type) {
        MovementType.Expense -> Kind.Expense
        MovementType.Income -> Kind.Income
        null -> if (savedTransfer != null) Kind.Transfer else screen.kind
    }
    var kind by rememberSaveable { mutableStateOf(savedKind) }
    var amount by rememberSaveable { mutableLongStateOf(before?.amount ?: screen.amount) }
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

    fun describe(value: Long, id: String): String {
        val category = book.categories.find { it.id == id }?.name
        return if (category == null) formatMoney(value) else "${formatMoney(value)} en $category"
    }

    fun save() {
        if (kind == Kind.Transfer) {
            val input = TransferInput(amount, fromId, toId, date, note.trim())
            val target = accounts.find { it.id == toId }?.name
            val said = "Transferencia guardada: ${formatMoney(amount)} a $target"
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
            val said = (if (type == MovementType.Income) "Ingreso guardado: " else "Gasto guardado: ") + describe(amount, categoryId)
            if (record.isNew) {
                val title = input.note.ifEmpty { book.categories.find { it.id == categoryId }?.name.orEmpty() }
                create(said, { onCreated(kind) }, Waiting(record.id, title, transaction = input))
            } else {
                write(said, onBack) { save(record, input) }
            }
        }
    }

    val lost = saved?.let { "${describe(it.amount, it.categoryId)}. " }.orEmpty()
    val deletion = if (record.isNew) null else when (savedKind) {
        Kind.Transfer -> Deletion("¿Eliminar esta transferencia?", "El saldo de las dos cuentas se corrige solo.") {
            write("Transferencia eliminada", onBack) { deleteTransfer(record.id) }
        }
        Kind.Income -> Deletion("¿Eliminar este ingreso?", "${lost}El saldo de la cuenta se corrige solo.") {
            write("Ingreso eliminado", onBack) { deleteTransaction(record.id) }
        }
        Kind.Expense -> Deletion("¿Eliminar este gasto?", "${lost}El saldo de la cuenta se corrige solo.") {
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
            val frequent = remember { frequentExpenses(recent) }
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
            val usual = categoriesFor(book, type, recent)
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
        val example = when (kind) {
            Kind.Expense -> "Ej. Almuerzo con Laura"
            Kind.Income -> "Ej. Prima de diciembre"
            Kind.Transfer -> "Ej. Retiro del cajero"
        }
        NoteField(note, example) { note = it }
    }
}

/** With two accounts, the one that is not the chosen one. */
private fun onlyOther(ids: List<String>, chosen: String): String =
    if (chosen.isEmpty()) "" else ids.filter { it != chosen }.singleOrNull().orEmpty()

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

/** The account to start with: the only one, or the first of `usual` that is still open. */
fun usualAccount(accounts: List<Account>, usual: List<String>): String =
    accounts.singleOrNull()?.id ?: usual.find { id -> accounts.any { it.id == id } }.orEmpty()

/** On how many days something has to repeat to be a habit. */
private const val TIMES = 3

/**
 * What is paid again and again for the same value, like the bus. The most repeated goes first.
 * `movements` go from the newest.
 */
fun frequentExpenses(movements: List<Transaction>) = movements
    // Something that repeats by itself does not have to be written.
    .filter { it.type == MovementType.Expense && it.installments == 1 && !it.id.endsWith("_${it.date}") }
    .groupBy { listOf(it.amount, it.categoryId, it.accountId, it.note.lowercase()) }.values
    .map { same -> same.first() to same.distinctBy { it.date }.size }
    .filter { it.second >= TIMES }
    .sortedByDescending { it.second }
    .take(4)
    .map { it.first }
