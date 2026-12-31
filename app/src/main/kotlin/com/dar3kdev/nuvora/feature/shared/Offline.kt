package com.dar3kdev.nuvora.feature.shared

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.data.Waiting
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Confirm
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.domain.rules.formatDay
import com.dar3kdev.nuvora.domain.rules.formatMoney
import java.time.LocalDate

/** What can be done with the movements that are only on this phone. */
class WaitingActions(val send: () -> Unit, val discard: (String) -> Unit)

/** How old is what is on screen, and what the server does not have yet. Nothing with a connection. */
fun LazyListScope.offline(state: State, actions: WaitingActions) {
    val day = state.readOn
    if (state.offline && day != null) {
        item("offline") {
            Quiet(
                "Sin conexión. Lo que ves es de ${formatDay(day, "${LocalDate.now()}").replaceFirstChar(Char::lowercase)}.",
                Modifier.semantics { liveRegion = LiveRegionMode.Polite },
            )
        }
    }
    if (state.waiting.isNotEmpty()) item("waiting") { WaitingList(state.waiting, state.sending, actions) }
}

@Composable
private fun WaitingList(items: List<Waiting>, sending: Boolean, actions: WaitingActions) {
    val today = "${LocalDate.now()}"
    var discarding by remember { mutableStateOf<Waiting?>(null) }
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Title("Por enviar")
        CardBox {
            for (one in items) MoneyRow(one.title, formatMoney(one.amount), detail = formatDay(one.date, today))
        }
        if (items.any { it.problem == null }) {
            Quiet(
                "Están guardados en este teléfono y se envían solos cuando haya conexión y tengas Nuvora abierta. " +
                    "Tus saldos todavía no los cuentan.",
            )
            SecondButton(if (sending) "Enviando…" else "Enviar ahora", enabled = !sending, onClick = actions.send)
        }
        for (one in items) {
            if (one.problem == null) continue
            ErrorText("No se pudo guardar «${one.title}». ${one.problem}")
            SecondButton("Descartar") { discarding = one }
        }
    }
    discarding?.let { one ->
        Confirm(
            "¿Descartar «${one.title}»?", "No se guardará. Si lo necesitas, regístralo de nuevo.", "Descartar",
            { discarding = null },
        ) { actions.discard(one.id) }
    }
}
