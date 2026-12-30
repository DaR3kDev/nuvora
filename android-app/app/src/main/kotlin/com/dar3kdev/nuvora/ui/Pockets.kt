package com.dar3kdev.nuvora.ui

import androidx.annotation.DrawableRes
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.core.Account
import com.dar3kdev.nuvora.core.AccountType
import com.dar3kdev.nuvora.core.Pocket
import com.dar3kdev.nuvora.core.PocketInput
import com.dar3kdev.nuvora.core.PocketMove
import com.dar3kdev.nuvora.core.PocketMoveType
import com.dar3kdev.nuvora.core.PocketMovement
import com.dar3kdev.nuvora.core.PocketStatus
import com.dar3kdev.nuvora.rules.checkPocket
import com.dar3kdev.nuvora.rules.formatDay
import com.dar3kdev.nuvora.rules.formatMoney
import com.dar3kdev.nuvora.rules.formatPercent
import com.dar3kdev.nuvora.rules.goalPercent
import com.dar3kdev.nuvora.rules.parsePercent
import java.time.LocalDate

fun LazyListScope.pockets(book: Book, onOpen: (Screen) -> Unit) {
    val (archived, current) = book.pockets.partition { it.status == PocketStatus.Archived }
    val canCreate = book.openAccounts.any { it.type != AccountType.Card }
    item("header") {
        SectionHeader("Cajitas") {
            if (current.isNotEmpty() && canCreate) SecondButton("Crear") { onOpen(Screen.PocketEditor()) }
        }
    }
    if (current.isEmpty()) {
        item("empty") {
            Empty(
                "Aparta dinero para lo que quieres",
                if (canCreate) "Una cajita se llena poco a poco hasta su meta. El dinero sigue en tu cuenta, pero deja de contar como libre para gastar."
                else "Primero crea la cuenta donde está ese dinero.",
                if (canCreate) "Crear cajita" else "Crear cuenta",
            ) { onOpen(if (canCreate) Screen.PocketEditor() else Screen.AccountEditor()) }
        }
    } else {
        item("total") { Total("Apartado en cajitas", current.sumOf(Pocket::balance)) }
        items(current.size, key = { current[it].id }) { PocketCard(current[it], onOpen) }
    }
    if (archived.isNotEmpty()) {
        item("archived") {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Title("Archivadas")
                CardBox {
                    for (one in archived) {
                        MoneyRow(one.name, money(one.balance), detail = one.accountName) {
                            onOpen(Screen.Pocket(one.id))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PocketCard(pocket: Pocket, onOpen: (Screen) -> Unit) {
    Surface(
        onClick = { onOpen(Screen.Pocket(pocket.id)) },
        shape = CardShape,
        color = MaterialTheme.colorScheme.surface,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp), Arrangement.spacedBy(10.dp)) {
            Row(Modifier, Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                Symbol(pocketIcon(pocket.id), pocketColor(pocket.id))
                Column(Modifier.weight(1f)) {
                    Text(
                        pocket.name, maxLines = 1, overflow = TextOverflow.Ellipsis,
                        style = MaterialTheme.typography.labelLarge,
                    )
                    val status = pocket.status.label.takeIf { pocket.status != PocketStatus.Active }
                    Quiet(listOfNotNull(pocket.accountName, status).joinToString(", "))
                }
                Text(money(pocket.balance), style = MaterialTheme.typography.titleMedium)
            }
            Goal(pocket)
        }
    }
}

@Composable
private fun Goal(pocket: Pocket) {
    val goal = pocket.goalAmount ?: return
    val percent = goalPercent(pocket.balance, goal)
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Bar(percent / 100f, pocketColor(pocket.id))
        Quiet("$percent % de ${money(goal)}")
    }
}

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

private fun hintOf(status: PocketStatus) = when (status) {
    PocketStatus.Active -> "En pausa no recibe aportes automáticos. Para archivarla debe quedar en ${formatMoney(0)}."
    PocketStatus.Paused -> "Está en pausa: no recibe aportes automáticos hasta que la reanudes."
    PocketStatus.Completed -> "Está completada: ya no recibe dinero. Puedes retirarlo o trasladarlo."
    PocketStatus.Archived -> "Está archivada: conserva su historial y no recibe dinero."
}

@Composable
fun PocketScreen(
    pocket: Pocket?,
    /** Nothing while it is on its way. */
    history: List<PocketMovement>?,
    offline: Boolean,
    form: FormState,
    onOpen: (Screen) -> Unit,
    write: Write,
    onBack: () -> Unit,
) {
    if (pocket == null) {
        Page("Cajita", onBack) { Empty("Esa cajita ya no existe", "Vuelve a la lista de cajitas.") }
        return
    }
    val (id, name) = pocket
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
        Total("Apartado en ${pocket.accountName}", pocket.balance, pocket.description.ifEmpty { null })
        Goal(pocket)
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
            if (history == null) Quiet(if (offline) "Sin conexión no se puede ver el historial." else "Cargando…")
            else if (history.isEmpty()) Quiet("Aquí verás cada aporte, retiro y traslado.")
            else CardBox { for (one in history) HistoryRow(one, id) }
        }
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Title("Estado")
            Quiet(hintOf(pocket.status))
            if (form.error != null) ErrorText(form.error)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for ((label, status) in changesOf(pocket.status)) {
                    SecondButton(label, enabled = !form.saving) {
                        write("Cajita ${status.label.lowercase()}", {}) { setStatus(id, status) }
                    }
                }
                // One that has held money keeps its history: it can only be archived.
                if (history?.isEmpty() == true) {
                    SecondButton("Eliminar", enabled = !form.saving) { deleting = true }
                }
            }
        }
    }
    if (deleting) {
        Confirm("¿Eliminar «$name»?", null, "Eliminar", { deleting = false }) {
            write("Cajita eliminada", onBack) { deletePocket(id) }
        }
    }
}

@Composable
private fun Details(pocket: Pocket) {
    val goal = pocket.goalAmount
    val rows = listOfNotNull(
        pocket.deadline?.let { "Fecha límite" to formatDay(it, "${LocalDate.now()}") },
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

@Composable
fun PocketEditor(pocket: Pocket?, accounts: List<Account>, form: FormState, write: Write, onBack: () -> Unit) {
    val record = rememberRecord(pocket?.id)
    val holders = accounts.filter { it.type != AccountType.Card }
    var name by rememberSaveable { mutableStateOf(pocket?.name.orEmpty()) }
    var accountId by rememberSaveable {
        mutableStateOf(pocket?.accountId ?: holders.singleOrNull()?.id.orEmpty())
    }
    var goal by rememberSaveable { mutableLongStateOf(pocket?.goalAmount ?: 0) }
    var description by rememberSaveable { mutableStateOf(pocket?.description.orEmpty()) }
    val goalAmount = goal.takeIf { it > 0 }
    var deadline by rememberSaveable { mutableStateOf(pocket?.deadline) }
    var auto by rememberSaveable { mutableLongStateOf(pocket?.autoAmount ?: 0) }
    var autoDay by rememberSaveable { mutableStateOf(pocket?.autoDay?.toString() ?: "1") }
    var part by rememberSaveable {
        mutableStateOf(pocket?.incomePercent?.takeIf { it > 0 }?.let(::formatPercent).orEmpty())
    }
    val day = autoDay.toIntOrNull()
    val percent = if (part.isBlank()) 0.0 else parsePercent(part)
    FormPage(
        if (record.isNew) "Nueva cajita" else "Editar cajita",
        form,
        problem = checkPocket(name, accountId, goalAmount) ?: when {
            auto > 0 && day !in 1..28 -> "Escribe un día entre 1 y 28."
            percent == null || percent !in 0.0..100.0 -> "Escribe un porcentaje entre 0 y 100, con máximo dos decimales."
            else -> null
        },
        onSave = {
            val input = PocketInput(
                name.trim(), accountId, goalAmount, description.trim(),
                deadline, auto.takeIf { it > 0 }, day.takeIf { auto > 0 }, percent ?: 0.0,
            )
            write(if (record.isNew) "Cajita creada" else "Cajita actualizada", onBack) { save(record, input) }
        },
        onBack = onBack,
    ) {
        TextField("Nombre", name, { name = it }, max = 40, focused = record.isNew)
        if (record.isNew) {
            Choices(
                "¿En qué cuenta está el dinero?",
                "El dinero sigue en la cuenta, apartado. Luego no se puede cambiar.",
            ) {
                for (one in holders) Choice(one.name, one.id == accountId) { accountId = one.id }
            }
        }
        MoneyField("Meta (opcional)", goal, { goal = it }, hint = "Cuánto quieres reunir")
        OptionalDateField("Fecha límite (opcional)", deadline) { deadline = it }
        TextField("Descripción (opcional)", description, { description = it }, max = 200)
        Folded("Más opciones", "Aportes automáticos") {
            MoneyField("Aporte fijo cada mes", auto, { auto = it }, hint = null)
            if (auto > 0) TextField("Día del aporte", autoDay, { autoDay = it }, max = 2, number = true, hint = "Entre 1 y 28. Se hace al abrir Nuvora ese día o después, si la cuenta tiene saldo")
            TextField(
                "Porcentaje de cada ingreso", part, { part = it }, max = 5, decimal = true,
                hint = "De cada ingreso que registres en la cuenta, esta parte pasa a la cajita",
            )
        }
    }
}

@Composable
fun PocketMoveEditor(screen: Screen.PocketMove, book: Book, form: FormState, write: Write, onBack: () -> Unit) {
    val type = screen.type
    val label = when (type) {
        PocketMoveType.Deposit -> "Aportar"
        PocketMoveType.Withdrawal -> "Retirar"
        PocketMoveType.Transfer -> "Trasladar"
    }
    val pocket = book.pockets.find { it.id == screen.id }
    val account = book.accounts.find { it.id == pocket?.accountId }
    if (pocket == null || account == null) {
        Page(label, onBack) { Empty("Esa cajita ya no existe", "Vuelve a la lista de cajitas.") }
        return
    }
    val targets = book.pockets.filter {
        it.id != pocket.id && it.accountId == pocket.accountId && it.status.receives
    }
    if (type == PocketMoveType.Transfer && targets.isEmpty()) {
        Page(label, onBack) {
            Empty(
                "No hay otra cajita en esta cuenta",
                "Crea otra cajita en ${account.name} para trasladarle dinero.",
            )
        }
        return
    }
    val record = rememberRecord(null)
    var amount by rememberSaveable { mutableLongStateOf(0) }
    var targetId by rememberSaveable { mutableStateOf(targets.singleOrNull()?.id.orEmpty()) }
    var note by rememberSaveable { mutableStateOf("") }
    val limit = if (type == PocketMoveType.Deposit) maxOf(account.available, 0) else pocket.balance
    val problem = when {
        amount == 0L -> "Escribe un valor mayor que cero."
        amount > limit && type == PocketMoveType.Deposit ->
            "La cuenta solo tiene ${formatMoney(limit)} disponibles."
        amount > limit -> "«${pocket.name}» solo tiene ${formatMoney(limit)}."
        type == PocketMoveType.Transfer && targetId.isEmpty() -> "Elige una cajita."
        else -> null
    }
    FormPage(
        "$label · ${pocket.name}",
        form,
        problem,
        saveLabel = label,
        onSave = {
            val input = when (type) {
                PocketMoveType.Deposit -> PocketMove(type, amount, note.trim(), toPocketId = pocket.id)
                PocketMoveType.Withdrawal -> PocketMove(type, amount, note.trim(), fromPocketId = pocket.id)
                PocketMoveType.Transfer -> PocketMove(type, amount, note.trim(), pocket.id, targetId)
            }
            val saved = when (type) {
                PocketMoveType.Deposit -> "Aporte guardado"
                PocketMoveType.Withdrawal -> "Retiro guardado"
                PocketMoveType.Transfer -> "Traslado guardado"
            }
            write(saved, onBack) { move(record.id, input) }
        },
        onBack = onBack,
    ) {
        MoneyField(
            "Valor", amount, { amount = it }, large = true, focused = true,
            hint = if (type == PocketMoveType.Deposit) "${account.name} tiene ${formatMoney(limit)} disponibles."
            else "«${pocket.name}» tiene ${formatMoney(limit)}.",
        )
        if (type == PocketMoveType.Transfer) {
            Choices("Hacia") {
                for (one in targets) Choice(one.name, one.id == targetId) { targetId = one.id }
            }
        }
        NoteField(note) { note = it }
    }
}
