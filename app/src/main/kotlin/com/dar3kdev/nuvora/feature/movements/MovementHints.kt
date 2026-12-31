package com.dar3kdev.nuvora.feature.movements

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.PartKind
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.domain.Transaction
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.feature.shared.money

class Limits(val month: Month? = null, val budgets: List<Budget> = emptyList(), val salary: SalaryMonth? = null)

/** What an expense leaves in its budget and in its part of the salary, before saving it. */
@Composable
fun Hints(limits: Limits, before: Limits, saved: Transaction?, categories: List<Category>, categoryId: String, amount: Long) {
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
