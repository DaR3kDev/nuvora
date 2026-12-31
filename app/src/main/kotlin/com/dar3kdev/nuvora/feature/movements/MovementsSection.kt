package com.dar3kdev.nuvora.feature.movements

import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.runtime.Composable
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.MonthPicker
import com.dar3kdev.nuvora.design.SectionHeader
import com.dar3kdev.nuvora.design.Segments
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.Movement
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.nameOf
import com.dar3kdev.nuvora.feature.shared.Day
import com.dar3kdev.nuvora.feature.shared.WaitingActions
import com.dar3kdev.nuvora.feature.shared.offline
import com.dar3kdev.nuvora.navigation.Screen

@Composable
fun MovementsHeader(state: State, onMonth: (Month?) -> Unit, onOpen: (Screen) -> Unit) {
    SectionHeader("Movimientos") {
        SymbolButton(Icons.Repeat, "Movimientos que se repiten") { onOpen(Screen.RecurringList) }
        SymbolButton(Icons.Search, "Buscar") { onOpen(Screen.Search) }
    }
    state.book?.let { MonthPicker(it.month, !state.loading, onMonth) }
}

fun LazyListScope.movements(
    state: State,
    book: Book,
    onOpen: (Screen) -> Unit,
    waiting: WaitingActions,
    filter: MovementType?,
    onFilter: (MovementType?) -> Unit,
) {
    item("filter") {
        Segments(listOf(null, MovementType.Income, MovementType.Expense), filter, ::nameOf, onFilter)
    }
    offline(state, waiting)
    val shown = if (filter == null) book.movements else book.transactions.filter { it.type == filter }
    if (shown.isEmpty()) {
        item("empty") {
            Empty(
                "No hay ${nameOf(filter).lowercase().replace("todos", "movimientos")} este mes",
                "Toca el botón + para registrar uno, o mira otro mes con las flechas.",
            )
        }
    }
    // Only the days on screen are drawn.
    val days = shown.groupBy(Movement::date).toList()
    items(days.size, key = { "day ${days[it].first}" }) { index ->
        val (day, list) = days[index]
        Day(day, list, onOpen)
    }
}

private fun nameOf(filter: MovementType?) = when (filter) {
    null -> "Todos"
    MovementType.Income -> "Ingresos"
    MovementType.Expense -> "Gastos"
}
