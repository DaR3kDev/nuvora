package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.core.Account
import com.dar3kdev.nuvora.core.AccountInput
import com.dar3kdev.nuvora.core.AccountType
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.Movement
import com.dar3kdev.nuvora.core.Transaction
import com.dar3kdev.nuvora.core.Transfer
import com.dar3kdev.nuvora.rules.checkAccount
import com.dar3kdev.nuvora.rules.formatMoney
import kotlin.math.abs

private val Account.icon: Int
    get() = when (type) {
        AccountType.Cash -> Icons.Cash
        AccountType.Bank -> Icons.Bank
        AccountType.Savings -> Icons.Savings
        AccountType.Card -> Icons.Card
    }

/** Something about it that its name and its balance do not say. */
private val Account.detail: String?
    get() = when {
        reserved > 0 -> "Disponible ${formatMoney(available)}"
        creditLimit != null -> "Te quedan ${formatMoney(creditLimit!! + balance)}"
        // Many people name an account after its type: once is enough.
        type.label == name -> null
        else -> type.label
    }

fun LazyListScope.accounts(book: Book, onOpen: (Screen) -> Unit) {
    val (archived, open) = book.accounts.partition(Account::archived)
    item("header") {
        SectionHeader("Cuentas") {
            if (open.isNotEmpty()) SecondButton("Crear") { onOpen(Screen.AccountEditor()) }
        }
    }
    if (open.isEmpty()) {
        item("empty") {
            Empty(
                "Aún no tienes cuentas",
                "Crea una por cada lugar donde guardas dinero: efectivo, banco o tarjeta.",
                "Crear cuenta",
            ) { onOpen(Screen.AccountEditor()) }
        }
    }
    if (open.size > 1) item("total") { Total("Total en tus cuentas", open.sumOf(Account::balance)) }
    if (open.isNotEmpty()) item("open") { AccountList(open, onOpen) }
    if (open.size > 1) {
        item("transfer") {
            SecondButton("Transferir entre cuentas") { onOpen(Screen.Movement(Kind.Transfer)) }
        }
    }
    if (archived.isNotEmpty()) {
        item("archived") {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Title("Archivadas")
                AccountList(archived, onOpen)
            }
        }
    }
}

@Composable
private fun AccountList(accounts: List<Account>, onOpen: (Screen) -> Unit) {
    val colors = MaterialTheme.colorScheme
    CardBox {
        for (one in accounts) {
            MoneyRow(
                one.name,
                formatMoney(one.balance),
                detail = one.detail,
                icon = one.icon,
                amountColor = if (one.balance < 0) colors.error else colors.onSurface,
            ) { onOpen(Screen.Account(one.id)) }
        }
    }
}

@Composable
fun AccountScreen(
    account: Account?,
    book: Book,
    form: FormState,
    loading: Boolean,
    onMonth: (Month?) -> Unit,
    onOpen: (Screen) -> Unit,
    write: Write,
    onBack: () -> Unit,
) {
    if (account == null) {
        Page("Cuenta", onBack) { Empty("Esa cuenta ya no existe", "Vuelve a la lista de cuentas.") }
        return
    }
    val card = account.type == AccountType.Card
    val id = account.id
    val movements = book.movements.filter { one ->
        when (one) {
            is Transaction -> one.accountId == id
            is Transfer -> one.fromAccountId == id || one.toAccountId == id
        }
    }
    Page(
        account.name,
        onBack,
        actions = { SymbolButton(Icons.Edit, "Editar cuenta") { onOpen(Screen.AccountEditor(id)) } },
    ) {
        Total(
            if (card) "Saldo de la tarjeta" else "Saldo",
            account.balance,
            when {
                account.reserved > 0 ->
                    "${formatMoney(account.reserved)} en cajitas, ${formatMoney(account.available)} disponible"
                account.creditLimit != null ->
                    "Te quedan ${formatMoney(account.creditLimit!! + account.balance)} de ${formatMoney(account.creditLimit!!)}"
                else -> null
            },
        )
        if (!account.archived && book.openAccounts.size > 1) {
            SecondButton(if (card) "Pagar tarjeta" else "Transferir a esta cuenta") {
                onOpen(Screen.Movement(Kind.Transfer, accountId = id))
            }
        }
        MonthPicker(book.month, !loading, onMonth)
        if (movements.isEmpty()) Quiet("Sin movimientos en esta cuenta este mes.")
        for ((day, list) in movements.groupBy(Movement::date)) Day(day, list, onOpen)
        Archive(account, form, write)
    }
}

/** Hides an account that is no longer used, without losing its movements. */
@Composable
private fun Archive(account: Account, form: FormState, write: Write) {
    val archived = account.archived
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Quiet(
            if (archived) "Está archivada. Al reactivarla vuelve a tus listas, con todo su historial."
            else "Si ya no la usas, puedes archivarla: conserva sus movimientos. Debe quedar en ${formatMoney(0)} y sin cajitas activas.",
        )
        if (form.error != null) ErrorText(form.error)
        SecondButton(if (archived) "Reactivar" else "Archivar cuenta", enabled = !form.saving) {
            write(if (archived) "Cuenta activa" else "Cuenta archivada", {}) { setArchived(account.id, !archived) }
        }
    }
}

@Composable
fun AccountEditor(account: Account?, form: FormState, write: Write, onBack: () -> Unit, onDeleted: () -> Unit) {
    val record = rememberRecord(account?.id)
    val isNew = record.isNew
    var name by rememberSaveable { mutableStateOf(account?.name.orEmpty()) }
    var type by rememberSaveable { mutableStateOf(account?.type ?: AccountType.Cash) }
    // Apart from the amount, because number pads have no minus key.
    var owes by rememberSaveable { mutableStateOf((account?.initialBalance ?: 0) < 0) }
    var initial by rememberSaveable { mutableLongStateOf(abs(account?.initialBalance ?: 0)) }
    var limit by rememberSaveable { mutableLongStateOf(account?.creditLimit ?: 0) }
    var cutoff by rememberSaveable { mutableStateOf(account?.cutoffDay?.toString().orEmpty()) }
    var payment by rememberSaveable { mutableStateOf(account?.paymentDay?.toString().orEmpty()) }
    val card = type == AccountType.Card
    val input = AccountInput(
        name.trim(), type, if (owes) -initial else initial,
        limit.takeIf { card && it > 0 },
        cutoff.toIntOrNull().takeIf { card },
        payment.toIntOrNull().takeIf { card },
    )
    FormPage(
        if (isNew) "Nueva cuenta" else "Editar cuenta",
        form,
        problem = input.run { checkAccount(name, initialBalance, creditLimit, cutoffDay, paymentDay) },
        onSave = { write(if (isNew) "Cuenta creada" else "Cuenta actualizada", onBack) { save(record, input) } },
        onBack = onBack,
        deletion = if (isNew) null else Deletion(
            "¿Eliminar «${account?.name}»?", "Solo se puede si no tiene movimientos ni cajitas.",
        ) { write("Cuenta eliminada", onDeleted) { deleteAccount(record.id) } },
    ) {
        TextField("Nombre", name, { name = it }, max = 40, focused = isNew)
        Choices("Tipo") {
            for (one in AccountType.entries) {
                Choice(one.label, one == type) {
                    type = one
                    // A card usually starts with a debt, and the rest with money.
                    if (isNew) owes = one == AccountType.Card
                }
            }
        }
        Choices(if (isNew) "Hoy en esta cuenta" else "Al empezar a usar Nuvora") {
            Choice("Tengo", !owes) { owes = false }
            Choice("Debo", owes) { owes = true }
        }
        MoneyField(
            if (!isNew) "Saldo inicial" else if (owes) "¿Cuánto debes?" else "¿Cuánto tienes?",
            initial,
            { initial = it },
            hint = if (isNew) "Nuvora parte de este valor y lo cambia con cada movimiento" else null,
        )
        if (card) {
            MoneyField(
                "Cupo (opcional)", limit, { limit = it },
                hint = "Para ver cuánto te queda disponible en la tarjeta",
            )
            TextField(
                "Día de corte (opcional)", cutoff, { cutoff = it }, max = 2, number = true,
                hint = "Lo que compres después entra en el siguiente extracto",
            )
            TextField("Día de pago (opcional)", payment, { payment = it }, max = 2, number = true)
        }
    }
}
