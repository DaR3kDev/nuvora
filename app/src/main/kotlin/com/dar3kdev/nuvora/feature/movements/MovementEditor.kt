package com.dar3kdev.nuvora.feature.movements

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.data.Record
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
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Transaction
import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.domain.TransferInput
import com.dar3kdev.nuvora.domain.rules.checkMovement
import com.dar3kdev.nuvora.domain.rules.checkTransfer
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.feature.shared.CategoryGrid
import com.dar3kdev.nuvora.feature.shared.NoAccounts
import com.dar3kdev.nuvora.feature.shared.categoriesFor
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.feature.shared.rememberRecord
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate

private val installmentChoices = listOf(1, 2, 3, 6, 12, 18, 24, 36, 48)

/** With the names of what was chosen, to say what was done. */
class MovementActions(
    val save: (Record, TransactionInput, category: String?) -> Unit,
    val transfer: (Record, TransferInput, target: String?) -> Unit,
    val delete: (id: String, Kind) -> Unit,
)

/** An expense, an income or a transfer, new or to correct. */
@Composable
fun MovementEditor(
    screen: Screen.Movement,
    book: Book,
    usualAccountIds: List<String>,
    form: FormState,
    actions: MovementActions,
    onBack: () -> Unit,
    /** What limits the expenses of a month. */
    limits: @Composable (day: String) -> Limits = { Limits() },
    /** Of the month before, to know what is usual also on the first days. */
    earlier: List<Transaction> = emptyList(),
    onOpen: (Screen) -> Unit = {},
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

    fun nameOf(id: String) = book.categories.find { it.id == id }?.name

    fun save() = if (kind == Kind.Transfer) {
        actions.transfer(record, TransferInput(amount, fromId, toId, date, note.trim()), accounts.find { it.id == toId }?.name)
    } else {
        val input = TransactionInput(type, amount, categoryId, accountId, date, note.trim(), if (withCard) installments else 1)
        actions.save(record, input, nameOf(categoryId))
    }

    val deletion = if (record.isNew) null else {
        val lost = saved?.let { "${describe(it.amount, nameOf(it.categoryId))}. " }.orEmpty()
        val (title, detail) = when (savedKind) {
            Kind.Transfer -> "¿Eliminar esta transferencia?" to "El saldo de las dos cuentas se corrige solo."
            Kind.Income -> "¿Eliminar este ingreso?" to "${lost}El saldo de la cuenta se corrige solo."
            Kind.Expense -> "¿Eliminar este gasto?" to "${lost}El saldo de la cuenta se corrige solo."
        }
        Deletion(title, detail) { actions.delete(record.id, savedKind) }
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
