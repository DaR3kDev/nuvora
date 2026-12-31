package com.dar3kdev.nuvora.feature.movements

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.Folded
import com.dar3kdev.nuvora.design.MoneyField
import com.dar3kdev.nuvora.design.OptionalDateField
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.domain.Found
import com.dar3kdev.nuvora.domain.Movement
import com.dar3kdev.nuvora.domain.SearchQuery
import com.dar3kdev.nuvora.domain.rules.count
import com.dar3kdev.nuvora.feature.shared.Asked
import com.dar3kdev.nuvora.feature.shared.Day
import com.dar3kdev.nuvora.feature.shared.Missing
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.navigation.Screen
import kotlinx.coroutines.delay

/** Long enough not to ask for every letter. */
private const val PAUSE_MS = 300L

private val kinds = listOf(null to "Todos", "expense" to "Gastos", "income" to "Ingresos", "transfer" to "Transferencias")

@Composable
fun SearchScreen(search: @Composable (SearchQuery) -> Asked<Found>, onOpen: (Screen) -> Unit, onBack: () -> Unit) {
    var text by rememberSaveable { mutableStateOf("") }
    var kind by rememberSaveable { mutableStateOf<String?>(null) }
    var from by rememberSaveable { mutableStateOf<String?>(null) }
    var to by rememberSaveable { mutableStateOf<String?>(null) }
    var min by rememberSaveable { mutableLongStateOf(0) }
    var max by rememberSaveable { mutableLongStateOf(0) }
    val query = SearchQuery(text.trim(), kind, from, to, min.takeIf { it > 0 }, max.takeIf { it > 0 })
    var asked by remember { mutableStateOf(query) }
    LaunchedEffect(query) {
        delay(PAUSE_MS)
        asked = query
    }
    Page("Buscar", onBack) {
        TextField(
            "Mercado, taxi, 25.000", text, { text = it }, max = 60, focused = true,
            hint = if (text.isEmpty()) "Por nota, categoría, cuenta o valor, en todos los meses" else null,
        )
        val active = query.filters
        Folded("Filtros", if (active == 0) "Tipo, fechas y valor" else count(active, "filtro activo", "filtros activos")) {
            Choices("Tipo") { for ((value, label) in kinds) Choice(label, value == kind) { kind = value } }
            OptionalDateField("Desde", from) { from = it }
            OptionalDateField("Hasta", to) { to = it }
            MoneyField("Valor mínimo", min, { min = it })
            MoneyField("Valor máximo", max, { max = it })
        }
        if (!asked.isEmpty) {
            val answer = search(asked)
            // The ones before stay while the next ones come: the screen does not blink at every word.
            var last by remember { mutableStateOf<Found?>(null) }
            LaunchedEffect(answer.value) { if (answer.value != null) last = answer.value }
            val found = answer.value ?: last.takeIf { answer.error == null }
            if (found == null) Missing(answer)
            else Column(Modifier.alpha(if (answer.value == null) 0.5f else 1f), Arrangement.spacedBy(24.dp)) { Results(found, onOpen) }
        }
    }
}

@Composable
private fun Results(found: Found, onOpen: (Screen) -> Unit) {
    val transfers = found.transfers.size
    if (found.count + transfers == 0) {
        Empty("No encontramos nada", "Prueba con otra palabra, un valor u otros filtros.")
        return
    }
    val totals = listOfNotNull(
        if (found.count > 0) count(found.count, "movimiento", "movimientos") else null,
        if (found.expense > 0) "salieron ${money(found.expense)}" else null,
        if (found.income > 0) "entraron ${money(found.income)}" else null,
        if (transfers > 0) count(transfers, "transferencia", "transferencias") else null,
    )
    Quiet(totals.joinToString(", "), Modifier.semantics { liveRegion = LiveRegionMode.Polite })
    val all = (found.transactions + found.transfers).sortedByDescending(Movement::date)
    for ((day, list) in all.groupBy(Movement::date)) Day(day, list, onOpen)
    if (found.count > found.transactions.size) {
        Quiet("Se muestran los ${found.transactions.size} movimientos más recientes. Escribe algo más para afinar.")
    }
}
