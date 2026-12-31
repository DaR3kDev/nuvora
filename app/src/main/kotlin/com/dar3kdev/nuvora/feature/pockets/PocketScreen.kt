package com.dar3kdev.nuvora.feature.pockets

import androidx.annotation.DrawableRes
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.CardShape
import com.dar3kdev.nuvora.design.Confirm
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.Folded
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.design.Total
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketMove
import com.dar3kdev.nuvora.domain.PocketMoveType
import com.dar3kdev.nuvora.domain.PocketMovement
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.rules.formatDay
import com.dar3kdev.nuvora.domain.rules.formatDayOfMonth
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.domain.rules.formatPercent
import com.dar3kdev.nuvora.feature.shared.Asked
import com.dar3kdev.nuvora.feature.shared.Change
import com.dar3kdev.nuvora.feature.shared.Missing
import com.dar3kdev.nuvora.feature.shared.PocketBox
import com.dar3kdev.nuvora.feature.shared.PocketLooks
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.feature.shared.toneOf
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate

/** What each status can become. */
private fun changesOf(status: PocketStatus): List<Pair<String, PocketStatus>> = when (status) {
    PocketStatus.Active -> listOf(
        "Pausar" to PocketStatus.Paused,
        "Marcar completada" to PocketStatus.Completed,
        "Archivar" to PocketStatus.Archived,
    )
    PocketStatus.Paused -> listOf("Reanudar" to PocketStatus.Active, "Archivar" to PocketStatus.Archived)
    PocketStatus.Completed -> listOf("Reactivar" to PocketStatus.Active, "Archivar" to PocketStatus.Archived)
    PocketStatus.Archived -> listOf("Reactivar" to PocketStatus.Active)
}

private fun titleOf(status: PocketStatus) = when (status) {
    PocketStatus.Active -> "Activa. Puedes pausarla, completarla o archivarla"
    PocketStatus.Paused -> "En pausa. Puedes reanudarla o archivarla"
    PocketStatus.Completed -> "Completada. Puedes reactivarla o archivarla"
    PocketStatus.Archived -> "Archivada. Puedes reactivarla"
}

private fun hintOf(status: PocketStatus) = when (status) {
    PocketStatus.Active -> "En pausa no recibe aportes automáticos. Para archivarla debe quedar en ${formatMoney(0)}."
    PocketStatus.Paused -> "No recibe aportes automáticos hasta que la reanudes."
    PocketStatus.Completed -> "Ya no recibe dinero. Puedes retirarlo o trasladarlo."
    PocketStatus.Archived -> "Conserva su historial y no recibe dinero."
}

@Composable
fun PocketScreen(
    pocket: Pocket?,
    /** All of them: its tone depends on how full the others are. */
    pockets: List<Pocket>,
    history: Asked<List<PocketMovement>>,
    form: FormState,
    onOpen: (Screen) -> Unit,
    onStatus: (PocketStatus) -> Unit,
    onDelete: () -> Unit,
    change: Change,
    onBack: () -> Unit,
) {
    if (pocket == null) {
        Page("Cajita", onBack) { Empty("Esa cajita ya no existe", "Vuelve a la lista de cajitas.") }
        return
    }
    val (id, name) = pocket
    val movements = history.value
    var deleting by remember { mutableStateOf(false) }
    Page(
        name,
        onBack,
        actions = {
            if (pocket.status != PocketStatus.Archived) {
                SymbolButton(Icons.Edit, "Editar cajita") { onOpen(Screen.PocketEditor(id)) }
            }
        },
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
            // The flag of a full one goes over it.
            val room = if (pocket.goalAmount == null) 0.dp else 24.dp
            Row(Modifier.padding(top = room), Arrangement.spacedBy(16.dp), Alignment.Bottom) {
                Box(Modifier.weight(1f)) { Total("Apartado en ${pocket.accountName}", pocket.balance, goalText(pocket)) }
                PocketBox(
                    id, pocket.balance, pocket.goalAmount, toneOf(id, pockets), 104.dp, Modifier.width(96.dp), lively = true,
                )
            }
            if (pocket.description.isNotEmpty()) Text(pocket.description)
        }
        Details(pocket)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            val move = { type: PocketMoveType -> onOpen(Screen.PocketMove(id, type)) }
            if (pocket.status.receives) Action(Icons.Plus, "Aportar", main = true) { move(PocketMoveType.Deposit) }
            if (pocket.balance > 0) {
                Action(Icons.Minus, "Retirar") { move(PocketMoveType.Withdrawal) }
                Action(Icons.Exchange, "Trasladar") { move(PocketMoveType.Transfer) }
            }
        }
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Title("Historial")
            if (movements == null) Missing(history)
            else if (movements.isEmpty()) Quiet("Aquí verás cada aporte, retiro y traslado.")
            else CardBox { for (one in movements) HistoryRow(one, id) }
        }
        if (pocket.status != PocketStatus.Archived) {
            Folded("Aspecto", "Su color y su icono") { PocketLooks(id, change) }
        }
        Folded("Estado", titleOf(pocket.status)) {
            val kept = if (movements?.isNotEmpty() == true) " Como ya tiene movimientos, no se puede eliminar." else ""
            Quiet(hintOf(pocket.status) + kept)
            if (form.error != null) ErrorText(form.error)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for ((label, status) in changesOf(pocket.status)) {
                    SecondButton(label, enabled = !form.saving) { onStatus(status) }
                }
                // One that has held money keeps its history: it can only be archived.
                if (movements?.isEmpty() == true) {
                    SecondButton("Eliminar", enabled = !form.saving) { deleting = true }
                }
            }
        }
    }
    if (deleting) {
        Confirm("¿Eliminar «$name»?", null, "Eliminar", { deleting = false }, onDelete)
    }
}

@Composable
private fun Details(pocket: Pocket) {
    val goal = pocket.goalAmount
    val rows = listOfNotNull(
        if (pocket.status == PocketStatus.Active) null else "Estado" to pocket.status.label,
        // From another year, to say all of it.
        pocket.deadline?.let { "Fecha límite" to formatDayOfMonth(it, "1900-01-01") },
        if (goal != null && pocket.balance < goal) "Falta" to money(goal - pocket.balance) else null,
        pocket.autoAmount?.let { "Aporte del día ${pocket.autoDay}" to money(it) },
        if (pocket.incomePercent > 0) "De cada ingreso" to "${formatPercent(pocket.incomePercent)} %" else null,
    )
    if (rows.isEmpty()) return
    CardBox {
        for ((label, value) in rows) {
            Row(Modifier.heightIn(min = 40.dp).padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(label, Modifier.weight(1f), color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(value)
            }
        }
    }
}

@Composable
private fun RowScope.Action(@DrawableRes icon: Int, label: String, main: Boolean = false, onClick: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val color = if (main) colors.background else colors.onSurface
    Surface(
        onClick = onClick,
        shape = CardShape,
        color = if (main) colors.onBackground else colors.surface,
        modifier = Modifier.weight(1f),
    ) {
        Column(
            Modifier.heightIn(min = 64.dp).padding(vertical = 12.dp),
            Arrangement.spacedBy(4.dp, Alignment.CenterVertically),
            Alignment.CenterHorizontally,
        ) {
            Symbol(icon, color)
            Text(label, color = color, maxLines = 1, style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun HistoryRow(movement: PocketMovement, pocketId: String) {
    val received = movement.toPocketId == pocketId
    val title = when {
        movement.origin == "income" -> "Parte de un ingreso"
        movement.origin == "schedule" -> "Aporte mensual"
        movement.origin == "reversal" -> "Ajuste por un ingreso corregido"
        movement.type == PocketMoveType.Transfer ->
            if (received) "Traslado desde ${movement.fromName}" else "Traslado a ${movement.toName}"
        else -> if (received) "Aporte" else "Retiro"
    }
    val day = formatDay(movement.date, "${LocalDate.now()}")
    MoneyRow(
        title,
        money(if (received) movement.amount else -movement.amount),
        detail = if (movement.note.isEmpty()) day else "$day, ${movement.note}",
        amountColor = MaterialTheme.colorScheme.run { if (received) tertiary else onSurface },
    )
}
