package com.dar3kdev.nuvora.feature.accounts

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.Folded
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.Line
import com.dar3kdev.nuvora.design.MainButton
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.MonthPicker
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.design.Total
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.CardStatus
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.Movement
import com.dar3kdev.nuvora.domain.Transaction
import com.dar3kdev.nuvora.domain.Transfer
import com.dar3kdev.nuvora.domain.entriesIn
import com.dar3kdev.nuvora.domain.rules.formatDay
import com.dar3kdev.nuvora.domain.rules.formatDayOfMonth
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.domain.rules.rangeOf
import com.dar3kdev.nuvora.feature.shared.BankCard
import com.dar3kdev.nuvora.feature.shared.Day
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate

@Composable
fun AccountScreen(
    account: Account?,
    book: Book,
    form: FormState,
    loading: Boolean,
    onMonth: (Month?) -> Unit,
    onOpen: (Screen) -> Unit,
    onArchive: (Boolean) -> Unit,
    onBack: () -> Unit,
    cardStatus: CardStatus? = null,
    debts: List<Debt> = emptyList(),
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
        if (card) BankCard(account)
        else Total(
            "Saldo",
            account.balance,
            when {
                account.reserved > 0 ->
                    "${money(account.reserved)} en cajitas, ${money(account.available)} disponible"
                account.creditLimit != null ->
                    "Te quedan ${money(account.creditLimit!! + account.balance)} de ${money(account.creditLimit!!)}"
                else -> null
            },
        )
        if (card) CardDetails(account, cardStatus)
        if (!account.archived && book.openAccounts.size > 1) {
            if (card) {
                MainButton("Pagar tarjeta", enabled = true) {
                    onOpen(Screen.Movement(Kind.Transfer, accountId = id, amount = cardStatus?.toPay ?: 0))
                }
            } else SecondButton("Transferir a esta cuenta") { onOpen(Screen.Movement(Kind.Transfer, accountId = id)) }
        }
        MonthPicker(book.month, !loading, onMonth)
        if (movements.isEmpty()) Quiet("Sin movimientos en esta cuenta este mes.")
        for ((day, list) in movements.groupBy(Movement::date)) Day(day, list, onOpen)
        val (first, last) = rangeOf(book.month.key)
        val entries = debts.entriesIn(id, first..last)
        if (entries.isNotEmpty()) {
            val today = "${LocalDate.now()}"
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Title("Deudas y préstamos")
                CardBox {
                    for (one in entries) {
                        MoneyRow(
                            one.title,
                            (if (one.change > 0) "+" else "") + money(one.change),
                            detail = formatDay(one.date, today),
                            amountColor = MaterialTheme.colorScheme.run { if (one.change > 0) tertiary else onSurface },
                        ) { onOpen(Screen.Debt(one.debtId)) }
                    }
                }
            }
        }
        Archive(account, form, onArchive)
    }
}

/** What to pay and when. */
@Composable
private fun CardDetails(account: Account, status: CardStatus?) {
    if (account.creditLimit == null && account.cutoffDay == null) {
        Quiet("Edita la tarjeta y escribe su cupo y sus días de corte y pago. Nuvora te dirá cuánto pagar y cuándo.")
    }
    if (status == null) return
    val today = "${LocalDate.now()}"
    val late = status.toPay > 0 && status.paymentDate < today
    val day = formatDayOfMonth(status.paymentDate, today)
    val colors = MaterialTheme.colorScheme
    CardBox {
        Line(if (late) "Pago vencido" else "Para pagar ahora", money(status.toPay), if (late) colors.error else colors.onSurface)
        val margin = Modifier.padding(start = 16.dp, end = 16.dp, bottom = 8.dp)
        Quiet(
            if (status.toPay == 0L) "Estás al día con el último extracto" else "${if (late) "Vencía" else "Vence"} el $day",
            margin,
        )
        Line("En el próximo extracto", money(status.next))
        Quiet(
            "Corta el ${formatDayOfMonth(status.nextCutoff, today)}. Son los valores de tus compras, sin intereses ni cuota de manejo.",
            margin,
        )
    }
}

/** Hides an account that is no longer used, without losing its movements. */
@Composable
private fun Archive(account: Account, form: FormState, onArchive: (Boolean) -> Unit) {
    val archived = account.archived
    Folded(
        if (archived) "Cuenta archivada" else "Archivar",
        if (archived) "No aparece al registrar movimientos" else "Si ya no usas esta cuenta",
    ) {
        Quiet(
            if (archived) "Al reactivarla vuelve a tus listas, con todo su historial."
            else "Deja de aparecer en tus listas y conserva sus movimientos. Debe quedar en ${formatMoney(0)} y sin cajitas activas.",
        )
        if (form.error != null) ErrorText(form.error)
        SecondButton(if (archived) "Reactivar" else "Archivar cuenta", enabled = !form.saving) { onArchive(!archived) }
    }
}
