package com.dar3kdev.nuvora.feature.debts

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.design.Bar
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.DateField
import com.dar3kdev.nuvora.design.Deletion
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.Folded
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.Landscape
import com.dar3kdev.nuvora.design.MainButton
import com.dar3kdev.nuvora.design.MoneyField
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.NoteField
import com.dar3kdev.nuvora.design.OptionalDateField
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.Scenery
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Segments
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.design.Total
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.DebtInput
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.PaymentInput
import com.dar3kdev.nuvora.domain.rules.checkDebt
import com.dar3kdev.nuvora.domain.rules.count
import com.dar3kdev.nuvora.domain.rules.formatDay
import com.dar3kdev.nuvora.domain.rules.formatDayOfMonth
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.feature.shared.rememberRecord
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate

@Composable
fun DebtsScreen(debts: List<Debt>, onOpen: (Screen) -> Unit, onBack: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    var chosen by rememberSaveable { mutableStateOf<DebtKind?>(null) }
    val (paid, pending) = debts.partition { it.left <= 0 }
    // It opens where there is something pending.
    val kind = chosen ?: if (pending.isNotEmpty() && pending.all { it.kind == DebtKind.Lent }) DebtKind.Lent else DebtKind.Owe
    val owe = kind == DebtKind.Owe
    val action = if (owe) "Anotar una deuda" else "Anotar un préstamo"
    val create = { onOpen(Screen.DebtEditor(kind = kind)) }
    Page("Deudas y préstamos", onBack) {
        Segments(DebtKind.entries, kind, DebtKind::label) { chosen = it }
        val own = pending.filter { it.kind == kind }
        if (own.isEmpty()) {
            if (owe) {
                Empty(
                    "No debes nada",
                    "Si alguien te presta dinero, anótalo aquí y registra cada abono hasta terminar.",
                    action, { Landscape(Scenery.Summit) }, create,
                )
            } else {
                Empty(
                    "Nadie te debe",
                    "Si prestas dinero, anótalo aquí para no olvidar quién te debe ni cuánto falta.",
                    action, { Landscape(Scenery.Trail) }, create,
                )
            }
        } else {
            Total(if (owe) "Debes en total" else "Te deben en total", own.sumOf(Debt::left))
            CardBox {
                for (one in own) {
                    MoneyRow(one.person, money(one.left), detail = detailOf(one)) { onOpen(Screen.Debt(one.id)) }
                    if (one.paid > 0) {
                        Bar(
                            one.paid.toFloat() / one.amount, colors.primary,
                            Modifier.padding(start = 16.dp, end = 16.dp, bottom = 12.dp),
                        )
                    }
                }
            }
            SecondButton(action, onClick = create)
        }
        val done = paid.filter { it.kind == kind }
        if (done.isNotEmpty()) {
            Folded("Pagadas", count(done.size, "deuda", "deudas")) {
                CardBox {
                    for (one in done) MoneyRow(one.person, money(one.amount), detail = "Pagada") { onOpen(Screen.Debt(one.id)) }
                }
            }
        }
    }
}

private fun detailOf(debt: Debt): String? {
    val today = "${LocalDate.now()}"
    val due = debt.dueDate ?: return debt.note.ifEmpty { null }
    return (if (due < today) "Venció el " else "Vence el ") + formatDayOfMonth(due, today)
}

@Composable
fun DebtScreen(debt: Debt?, accounts: List<Account>, onOpen: (Screen) -> Unit, onBack: () -> Unit) {
    if (debt == null) {
        Page("Deuda", onBack) { Empty("Esa deuda ya no existe", "Vuelve a la lista de deudas.") }
        return
    }
    val owe = debt.kind == DebtKind.Owe
    val today = "${LocalDate.now()}"
    val due = debt.dueDate
    Page(
        debt.person,
        onBack,
        actions = { SymbolButton(Icons.Edit, "Editar deuda") { onOpen(Screen.DebtEditor(debt.id, debt.kind)) } },
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Total(if (owe) "Te falta pagar" else "Te falta recibir", debt.left)
            Bar(debt.paid.toFloat() / debt.amount, MaterialTheme.colorScheme.primary)
            Quiet("Van ${money(debt.paid)} de ${money(debt.amount)}, desde el ${formatDayOfMonth(debt.date, today)}")
            if (due != null && debt.left > 0) {
                val day = formatDayOfMonth(due, today)
                if (due < today) ErrorText("Venció el $day") else Quiet("Vence el $day")
            }
            if (debt.note.isNotEmpty()) Text(debt.note)
        }
        if (debt.left > 0) {
            MainButton(if (owe) "Registrar abono" else "Registrar lo que te pagaron", enabled = true) {
                onOpen(Screen.Payment(debt.id))
            }
        }
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Title("Abonos")
            if (debt.payments.isEmpty()) Quiet("Todavía no hay abonos.")
            else CardBox {
                for (one in debt.payments) {
                    MoneyRow(
                        formatDay(one.date, today),
                        money(one.amount),
                        detail = accounts.find { it.id == one.accountId }?.name,
                    ) { onOpen(Screen.Payment(debt.id, one.id)) }
                }
            }
        }
    }
}

/** An account, or none when the money did not go through any of them. */
@Composable
private fun AccountChoice(label: String, hint: String, accounts: List<Account>, chosen: String?, onChoose: (String?) -> Unit) {
    Choices(label, hint) {
        for (one in accounts) Choice(one.name, one.id == chosen) { onChoose(one.id) }
        Choice("Ninguna", chosen == null) { onChoose(null) }
    }
}

@Composable
fun DebtEditor(
    debt: Debt?,
    initialKind: DebtKind,
    accounts: List<Account>,
    form: FormState,
    onSave: (Record, DebtInput) -> Unit,
    onDelete: (id: String) -> Unit,
    onBack: () -> Unit,
) {
    val record = rememberRecord(debt?.id)
    var kind by rememberSaveable { mutableStateOf(debt?.kind ?: initialKind) }
    var amount by rememberSaveable { mutableLongStateOf(debt?.amount ?: 0) }
    var person by rememberSaveable { mutableStateOf(debt?.person.orEmpty()) }
    var accountId by rememberSaveable { mutableStateOf(debt?.accountId) }
    var date by rememberSaveable { mutableStateOf(debt?.date ?: "${LocalDate.now()}") }
    var dueDate by rememberSaveable { mutableStateOf(debt?.dueDate) }
    var note by rememberSaveable { mutableStateOf(debt?.note.orEmpty()) }
    val owe = kind == DebtKind.Owe
    FormPage(
        if (record.isNew) "Nueva deuda" else "Editar deuda",
        form,
        problem = checkDebt(person, amount, date, dueDate, note),
        onSave = {
            onSave(record, DebtInput(kind, person.trim(), amount, accountId, date, dueDate, note.trim()))
        },
        onBack = onBack,
        deletion = if (record.isNew) null else Deletion(
            "¿Eliminar la deuda con «${debt?.person}»?",
            "También se eliminan sus abonos, y los saldos de tus cuentas se corrigen solos.",
        ) { onDelete(record.id) },
    ) {
        MoneyField("Valor", amount, { amount = it }, large = true, focused = record.isNew)
        Segments(DebtKind.entries, kind, DebtKind::label) { kind = it }
        TextField(
            if (owe) "¿A quién le debes?" else "¿Quién te debe?", person, { person = it }, max = 40,
            hint = "Por ejemplo, Laura o Banco",
        )
        AccountChoice(
            if (owe) "¿A qué cuenta llegó el dinero?" else "¿De qué cuenta salió el dinero?",
            "Con «Ninguna» no cambia ningún saldo. Úsala si la deuda es de antes.",
            accounts.filter { !it.archived || it.id == debt?.accountId }, accountId,
        ) { accountId = it }
        DateField(date, "¿Cuándo fue?") { date = it }
        OptionalDateField("Fecha para pagar (opcional)", dueDate) { dueDate = it }
        NoteField(note, "Ej. Para el arreglo de la moto") { note = it }
    }
}

@Composable
fun PaymentEditor(
    debt: Debt?,
    id: String?,
    accounts: List<Account>,
    form: FormState,
    onSave: (Debt, Record, PaymentInput) -> Unit,
    onDelete: (debtId: String, id: String) -> Unit,
    onBack: () -> Unit,
) {
    val payment = debt?.payments?.find { it.id == id }
    if (debt == null || (id != null && payment == null)) {
        Page("Abono", onBack) { Empty("Ese abono ya no existe", "Vuelve a la lista de deudas.") }
        return
    }
    val record = rememberRecord(id)
    val owe = debt.kind == DebtKind.Owe
    val left = debt.leftWithout(record.id)
    val usable = accounts.filter { !it.archived || it.id == payment?.accountId }
    var amount by rememberSaveable { mutableLongStateOf(payment?.amount ?: 0) }
    var date by rememberSaveable { mutableStateOf(payment?.date ?: "${LocalDate.now()}") }
    var accountId by rememberSaveable {
        // The one of the debt, unless it is archived by now.
        mutableStateOf(if (payment != null) payment.accountId else debt.accountId?.takeIf { one -> usable.any { it.id == one } })
    }
    FormPage(
        if (record.isNew) "Nuevo abono" else "Editar abono",
        form,
        problem = when {
            amount == 0L -> "Escribe un valor mayor que cero."
            amount > left -> "Solo quedan ${formatMoney(left)} por pagar."
            else -> null
        },
        onSave = { onSave(debt, record, PaymentInput(amount, accountId, date)) },
        onBack = onBack,
        deletion = payment?.let {
            Deletion("¿Eliminar este abono?", "El saldo de la cuenta se corrige solo.") { onDelete(debt.id, it.id) }
        },
    ) {
        MoneyField(
            "Valor del abono", amount, { amount = it }, large = true, focused = record.isNew,
            hint = "Quedan ${formatMoney(left)} por pagar",
        )
        AccountChoice(
            if (owe) "¿De qué cuenta sale?" else "¿A qué cuenta llega?",
            "Con «Ninguna» no cambia ningún saldo.", usable, accountId,
        ) { accountId = it }
        DateField(date) { date = it }
    }
}
