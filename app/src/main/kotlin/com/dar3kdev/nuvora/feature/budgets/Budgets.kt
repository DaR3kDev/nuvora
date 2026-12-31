package com.dar3kdev.nuvora.feature.budgets

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.design.CardShape
import com.dar3kdev.nuvora.design.Deletion
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Landscape
import com.dar3kdev.nuvora.design.MoneyField
import com.dar3kdev.nuvora.design.MonthPicker
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.Scenery
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.History
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.rules.checkBudget
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.feature.shared.Asked
import com.dar3kdev.nuvora.feature.shared.BudgetProgress
import com.dar3kdev.nuvora.feature.shared.CategoryGrid
import com.dar3kdev.nuvora.feature.shared.Missing
import com.dar3kdev.nuvora.feature.shared.Write
import com.dar3kdev.nuvora.feature.shared.categoriesFor
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.navigation.Screen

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
                "Crear presupuesto", { Landscape(Scenery.Valley) }, create,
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
            write(if (id == null) "Presupuesto creado: ${formatMoney(limit)} al mes" else "Presupuesto actualizado", onBack) {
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
