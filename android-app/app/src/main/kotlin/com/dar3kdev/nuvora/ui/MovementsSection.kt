package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.Movement
import com.dar3kdev.nuvora.core.MovementType
import com.dar3kdev.nuvora.core.Transaction
import com.dar3kdev.nuvora.core.Transfer
import com.dar3kdev.nuvora.rules.formatDay
import com.dar3kdev.nuvora.rules.formatMoney
import java.time.LocalDate

fun LazyListScope.movements(book: Book, loading: Boolean, onOpen: (Screen) -> Unit, onMonth: (Month?) -> Unit) {
    item("header") { SectionHeader("Movimientos") }
    item("month") { MonthPicker(book.month, !loading, onMonth) }
    if (book.movements.isEmpty()) {
        item("empty") {
            Empty(
                "No hay movimientos este mes",
                "Toca el botón + para registrar uno, o mira otro mes con las flechas.",
            )
        }
    }
    // Only the days on screen are drawn.
    val days = book.movements.groupBy(Movement::date).toList()
    items(days.size, key = { "day ${days[it].first}" }) { index ->
        val (day, list) = days[index]
        Day(day, list, onOpen)
    }
}

@Composable
fun Day(day: String, movements: List<Movement>, onOpen: (Screen) -> Unit) {
    val spent = movements.filterIsInstance<Transaction>().filter { it.type == MovementType.Expense }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.padding(horizontal = 4.dp)) {
            Quiet(formatDay(day, "${LocalDate.now()}"), Modifier.weight(1f))
            // With only one, its row already says it.
            if (spent.size > 1) Quiet("Gastaste ${formatMoney(spent.sumOf(Transaction::amount))}")
        }
        CardBox { for (one in movements) MovementRow(one, null, onOpen) }
    }
}

/** `day` is said when the list has several. */
@Composable
fun MovementRow(movement: Movement, day: String?, onOpen: (Screen) -> Unit) {
    val colors = MaterialTheme.colorScheme
    when (movement) {
        is Transaction -> {
            val income = movement.type == MovementType.Income
            val title = movement.note.ifEmpty { movement.categoryName }
            val category = movement.categoryName.takeIf { movement.note.isNotEmpty() && day == null }
            MoneyRow(
                title,
                (if (income) "+" else "") + formatMoney(movement.amount),
                detail = listOfNotNull(day, category, movement.accountName).joinToString(", "),
                icon = categoryIcon(movement.categoryIcon),
                amountColor = if (income) colors.tertiary else colors.onSurface,
            ) { onOpen(Screen.Movement(if (income) Kind.Income else Kind.Expense, movement.id)) }
        }
        is Transfer -> MoneyRow(
            movement.note.ifEmpty { "Transferencia" },
            formatMoney(movement.amount),
            detail = listOfNotNull(day, "${movement.fromName} a ${movement.toName}").joinToString(", "),
            icon = Icons.Exchange,
            amountColor = colors.onSurfaceVariant,
        ) { onOpen(Screen.Movement(Kind.Transfer, movement.id)) }
    }
}
