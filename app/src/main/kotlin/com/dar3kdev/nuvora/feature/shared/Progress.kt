package com.dar3kdev.nuvora.feature.shared

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.Bar
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.PartKind
import com.dar3kdev.nuvora.domain.PartStatus
import com.dar3kdev.nuvora.domain.leftOf
import com.dar3kdev.nuvora.domain.rules.amounts
import com.dar3kdev.nuvora.domain.rules.daysLeft
import java.time.LocalDate

/** How full it is and, in the current month, what can be spent each day so that it lasts. */
@Composable
fun BudgetProgress(budget: Budget, month: Month, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    val days = daysLeft(month.key, "${LocalDate.now()}")
    val daily = if (budget.left > 0 && days > 0) budget.left / days else 0
    val color = if (budget.exceeded) colors.error else colors.onSurface
    Column(modifier.fillMaxWidth().semantics(mergeDescendants = true) {}, Arrangement.spacedBy(8.dp)) {
        Row(Modifier, Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
            Text(budget.name, Modifier.weight(1f))
            Text(leftOf(budget, amounts(LocalPreferences.current.hideAmounts)), color = color, style = MaterialTheme.typography.labelLarge)
        }
        Bar(budget.part, if (budget.exceeded) colors.error else colors.primary)
        Quiet(
            listOfNotNull(
                "Gastaste ${money(budget.spent)} de ${money(budget.limit)}",
                if (budget.near) "cerca del tope" else null,
                if (daily > 0) "${money(daily)} por día" else null,
            ).joinToString(", "),
        )
    }
}

/** What to put in this part, or spend from it, and how the month is going. */
@Composable
fun PartProgress(part: PartStatus, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    val saves = part.kind == PartKind.Save
    val text = leftOf(part, amounts(LocalPreferences.current.hideAmounts))
    Column(modifier.fillMaxWidth().semantics(mergeDescendants = true) {}, Arrangement.spacedBy(8.dp)) {
        Row(Modifier, Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
            Text(part.name, Modifier.weight(1f))
            Text(
                text,
                color = if (part.exceeded) colors.error else colors.onSurface,
                style = MaterialTheme.typography.labelLarge,
            )
        }
        Bar(part.part, if (part.exceeded) colors.error else colors.primary)
        Quiet("${if (saves) "Llevas" else "Gastaste"} ${money(part.used)} de ${money(part.assigned)} al mes")
    }
}
