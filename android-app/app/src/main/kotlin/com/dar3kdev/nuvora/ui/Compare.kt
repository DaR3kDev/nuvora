package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.core.Budget
import com.dar3kdev.nuvora.core.History
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.MovementType
import com.dar3kdev.nuvora.core.Summary
import kotlin.math.abs

/** "diciembre" */
fun nameOf(month: Month) = month.title.substringBefore(' ').lowercase()

@Composable
fun CompareScreen(history: History, onBack: () -> Unit) {
    val months = history.months
    val last = months.lastIndex
    var income by rememberSaveable { mutableStateOf(false) }
    var chosen by rememberSaveable { mutableIntStateOf(last) }
    fun History.Totals.total() = if (income) this.income else expense
    Page("Comparar meses", onBack) {
        if (months.all { it.income == 0L && it.expense == 0L }) {
            Empty("Aún no hay qué comparar", "Cuando registres movimientos, verás aquí tus últimos seis meses.")
            return@Page
        }
        Segments(listOf(false, true), income, { if (it) "Ingresos" else "Gastos" }) { income = it }
        val total = months[chosen].total()
        val before = months.getOrNull(chosen - 1)
        val running = if (chosen == last) ". Este mes todavía no termina" else ""
        Total(
            months[chosen].month.title,
            total,
            before?.let {
                val change = total - it.total()
                val name = nameOf(it.month)
                when {
                    it.total() == 0L && total > 0 -> "En $name no anotaste ${if (income) "ingresos" else "gastos"}"
                    change == 0L -> "Igual que en $name"
                    else -> "${money(abs(change))} ${if (change > 0) "más" else "menos"} que en $name"
                } + running
            },
        )
        CardBox { Bars(months.map { it.month to it.total() }, chosen) { chosen = it } }
        if (income || before == null) return@Page
        // The ones that changed the most go first.
        val changes = history.categories
            .map { Triple(it.name, it.totals[chosen], it.totals[chosen] - it.totals[chosen - 1]) }
            .filter { (_, now, change) -> now > 0 || change != 0L }
            .sortedByDescending { abs(it.third) }
        if (changes.isEmpty()) return@Page
        val name = nameOf(before.month)
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Title("Qué cambió frente a $name")
            CardBox {
                for ((category, now, change) in changes) {
                    val detail = when {
                        change == 0L -> "Igual"
                        change == now -> "Nada en $name"
                        change > 0 -> "${money(change)} más"
                        else -> "${money(-change)} menos"
                    }
                    MoneyRow(category, money(now), detail = detail)
                }
            }
        }
    }
}

/** One bar for each month. Only the chosen one is in color. */
@Composable
private fun Bars(months: List<Pair<Month, Long>>, chosen: Int, onChoose: (Int) -> Unit) {
    val colors = MaterialTheme.colorScheme
    val highest = maxOf(1, months.maxOf { it.second })
    Row(Modifier.padding(8.dp).selectableGroup()) {
        months.forEachIndexed { index, (month, total) ->
            val selected = index == chosen
            val amount = money(total)
            Column(
                Modifier.weight(1f).clip(ControlShape)
                    .selectable(selected, role = Role.RadioButton) { onChoose(index) }
                    .semantics { contentDescription = "${month.title}, $amount" }
                    .padding(vertical = 8.dp),
                Arrangement.spacedBy(8.dp),
                Alignment.CenterHorizontally,
            ) {
                Box(Modifier.height(140.dp).width(24.dp), Alignment.BottomCenter) {
                    Box(
                        // A month without anything keeps a line, so it does not look like missing data.
                        Modifier.fillMaxWidth().heightIn(min = 2.dp).fillMaxHeight(total.toFloat() / highest)
                            .clip(RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp))
                            .background(if (selected) colors.primary else colors.onSurfaceVariant.copy(alpha = 0.45f)),
                    )
                }
                Text(
                    month.title.take(3),
                    color = if (selected) colors.onSurface else colors.onSurfaceVariant,
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
        }
    }
}

/** How a month went, in sentences that anyone understands. */
@Composable
fun monthStory(summary: Summary, before: Summary, beforeName: String, budgets: List<Budget>): List<String> {
    val (income, expense) = summary.income to summary.expense
    val left = income - expense
    return buildList {
        if (income > 0 && left * 100 / income > 0) {
            add("De cada 100 pesos que entraron, te quedaron ${left * 100 / income}.")
        }
        val top = summary.expensesByCategory.firstOrNull()
        if (top != null && expense > 0) {
            val share = Math.round(top.total * 10.0 / expense)
            val part = if (share == 10L) "casi todo" else "$share de cada 10 pesos"
            val detail = if (summary.expensesByCategory.size > 1 && share > 0) ", $part" else ""
            add("Lo que más pesó fue ${top.name}: ${money(top.total)}$detail.")
        }
        if (before.expense > 0) {
            val change = expense - before.expense
            add(
                if (change == 0L) "Gastaste lo mismo que en $beforeName."
                else "Gastaste ${money(abs(change))} ${if (change > 0) "más" else "menos"} que en $beforeName.",
            )
        }
        val kept = budgets.count { !it.exceeded }
        if (budgets.isNotEmpty()) {
            add(
                when {
                    kept < budgets.size -> "Cumpliste $kept de ${budgets.size} presupuestos."
                    kept == 1 -> "Cumpliste tu presupuesto."
                    else -> "Cumpliste tus $kept presupuestos."
                },
            )
        }
    }
}

@Composable
fun MonthSummaryScreen(
    month: Month,
    summary: Asked<Summary>,
    before: Asked<Summary>,
    budgets: Asked<List<Budget>>,
    onMonth: (Month) -> Unit,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
) {
    Page("Resumen del mes", onBack) {
        MonthPicker(month, true, onMonth)
        val now = summary.value
        val last = before.value
        val limits = budgets.value
        if (now == null || last == null || limits == null) {
            Missing(listOf(summary, before, budgets).let { all -> all.find { it.error != null } ?: summary })
            return@Page
        }
        if (now.income == 0L && now.expense == 0L) {
            Empty("Nada anotado este mes", "Cuando registres ingresos o gastos, verás aquí cómo te fue.")
            return@Page
        }
        val left = now.income - now.expense
        val highest = maxOf(now.income, now.expense).toFloat()
        Total(if (left >= 0) "Te quedaron" else "Salió más de lo que entró", abs(left))
        CardBox {
            Flow("Entró", now.income, now.income / highest, MaterialTheme.colorScheme.primary)
            Flow("Salió", now.expense, now.expense / highest, MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f))
        }
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Title("En pocas palabras")
            CardBox {
                Column(Modifier.padding(horizontal = 16.dp, vertical = 12.dp), Arrangement.spacedBy(12.dp)) {
                    for (one in monthStory(now, last, nameOf(month.shift(-1)), limits)) Text(one)
                }
            }
        }
        SecondButton("Comparar meses") { onOpen(Screen.Compare) }
    }
}

@Composable
private fun Flow(label: String, total: Long, part: Float, color: androidx.compose.ui.graphics.Color) {
    Column(Modifier.padding(horizontal = 16.dp, vertical = 10.dp), Arrangement.spacedBy(8.dp)) {
        Row {
            Text(label, Modifier.weight(1f))
            Text(money(total), style = MaterialTheme.typography.labelLarge)
        }
        Bar(part, color)
    }
}

/** On how many days something has to repeat to be a habit. */
private const val TIMES = 3

/**
 * What is paid again and again for the same value, like the bus. The most repeated goes first.
 * `movements` go from the newest.
 */
fun frequentExpenses(movements: List<com.dar3kdev.nuvora.core.Transaction>) = movements
    // Something that repeats by itself does not have to be written.
    .filter { it.type == MovementType.Expense && it.installments == 1 && !it.id.endsWith("_${it.date}") }
    .groupBy { listOf(it.amount, it.categoryId, it.accountId, it.note.lowercase()) }.values
    .map { same -> same.first() to same.distinctBy { it.date }.size }
    .filter { it.second >= TIMES }
    .sortedByDescending { it.second }
    .take(4)
    .map { it.first }
