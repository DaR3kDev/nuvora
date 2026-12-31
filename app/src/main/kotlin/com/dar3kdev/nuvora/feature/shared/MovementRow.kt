package com.dar3kdev.nuvora.feature.shared

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.categoryIcon
import com.dar3kdev.nuvora.domain.Movement
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Transaction
import com.dar3kdev.nuvora.domain.Transfer
import com.dar3kdev.nuvora.domain.rules.formatDay
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate

@Composable
fun Day(day: String, movements: List<Movement>, onOpen: (Screen) -> Unit) {
    val spent = movements.filterIsInstance<Transaction>().filter { it.type == MovementType.Expense }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.padding(horizontal = 4.dp)) {
            Quiet(formatDay(day, "${LocalDate.now()}"), Modifier.weight(1f))
            // With only one, its row already says it.
            if (spent.size > 1) Quiet("Gastaste ${money(spent.sumOf(Transaction::amount))}")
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
                (if (income) "+" else "") + money(movement.amount),
                detail = listOfNotNull(day, category, movement.accountName).joinToString(", "),
                icon = categoryIcon(movement.categoryIcon),
                amountColor = if (income) colors.tertiary else colors.onSurface,
            ) { onOpen(Screen.Movement(if (income) Kind.Income else Kind.Expense, movement.id)) }
        }
        is Transfer -> MoneyRow(
            movement.note.ifEmpty { "Transferencia" },
            money(movement.amount),
            detail = listOfNotNull(day, "${movement.fromName} a ${movement.toName}").joinToString(", "),
            icon = Icons.Exchange,
            amountColor = colors.onSurfaceVariant,
        ) { onOpen(Screen.Movement(Kind.Transfer, movement.id)) }
    }
}
