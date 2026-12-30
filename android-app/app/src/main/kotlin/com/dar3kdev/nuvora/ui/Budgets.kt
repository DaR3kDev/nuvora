package com.dar3kdev.nuvora.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.core.Budget
import com.dar3kdev.nuvora.core.History
import com.dar3kdev.nuvora.core.Month
import com.dar3kdev.nuvora.core.MovementType
import com.dar3kdev.nuvora.rules.checkBudget
import com.dar3kdev.nuvora.rules.daysLeft
import com.dar3kdev.nuvora.rules.formatMoney
import java.time.LocalDate

@Composable
fun BudgetsScreen(
    month: Month,
    budgets: Asked<List<Budget>>,
    onMonth: (Month) -> Unit,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
) {
    val create = { onOpen(Screen.BudgetEditor()) }
    val list = budgets.value
    Page("Presupuestos", onBack) {
        if (list?.isEmpty() == true) {
            Empty(
                "Ponle un tope a tus gastos",
                "Elige una categoría, como Mercado, y cuánto quieres gastar al mes. Nuvora te dice cuánto te queda.",
                "Crear presupuesto", create,
            )
            return@Page
        }
        Column {
            MonthPicker(month, true, onMonth)
            if (list != null) {
                Quiet("Gastaste ${money(list.sumOf(Budget::spent))} de ${money(list.sumOf(Budget::limit))} presupuestados")
            }
        }
        if (list == null) Missing(budgets)
        else {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for (one in list) {
                    Surface(
                        onClick = { onOpen(Screen.BudgetEditor(one.id)) },
                        shape = CardShape,
                        color = MaterialTheme.colorScheme.surface,
                    ) { BudgetProgress(one, month, Modifier.padding(16.dp)) }
                }
            }
            SecondButton("Crear presupuesto", onClick = create)
        }
    }
}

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

fun leftOf(budget: Budget, money: (Long) -> String): String = when {
    budget.left == 0L -> "Llegaste al tope"
    budget.exceeded -> "Te pasaste por ${money(-budget.left)}"
    else -> "Quedan ${money(budget.left)}"
}

@Composable
fun BudgetEditor(
    id: String?,
    budgets: List<Budget>,
    book: Book,
    /** Up to the month before: the current one has not ended. */
    history: History?,
    form: FormState,
    write: Write,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
) {
    val budget = budgets.find { it.id == id }
    val taken = budgets.map(Budget::id)
    val free = categoriesFor(book, MovementType.Expense).filter { it.id !in taken }
    val title = if (id == null) "Nuevo presupuesto" else "Editar presupuesto"
    if (id != null && budget == null) {
        Page(title, onBack) { Empty("Ese presupuesto ya no existe", "Puedes crear otro para la misma categoría.") }
        return
    }
    if (id == null && free.isEmpty()) {
        Page(title, onBack) {
            Empty(
                "No quedan categorías libres", "Todas tus categorías de gastos ya tienen presupuesto.",
                "Crear categoría",
            ) { onOpen(Screen.CategoryEditor()) }
        }
        return
    }
    var categoryId by rememberSaveable { mutableStateOf(id.orEmpty()) }
    var limit by rememberSaveable { mutableLongStateOf(budget?.limit ?: 0) }
    FormPage(
        title,
        form,
        problem = if (categoryId.isEmpty()) "Elige una categoría." else checkBudget(limit),
        onSave = {
            write(if (id == null) "Presupuesto creado" else "Presupuesto actualizado", onBack) {
                saveBudget(categoryId, limit)
            }
        },
        onBack = onBack,
        deletion = budget?.let {
            Deletion("¿Quitar el presupuesto de «${it.name}»?", "La categoría y sus movimientos se quedan igual.") {
                write("Presupuesto eliminado", onBack) { deleteBudget(it.id) }
            }
        },
    ) {
        if (budget != null) Title(budget.name) else CategoryGrid(free, categoryId) { categoryId = it }
        val usual = history?.usual(categoryId) ?: 0
        MoneyField(
            "Tope cada mes", limit, { limit = it }, large = true,
            hint = if (usual > 0) "En los últimos meses gastaste cerca de ${formatMoney(usual)} al mes"
            else "Nuvora te avisa al acercarte, pero no te impide gastar",
        )
    }
}
