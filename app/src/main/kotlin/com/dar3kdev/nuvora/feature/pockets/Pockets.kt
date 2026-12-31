package com.dar3kdev.nuvora.feature.pockets

import androidx.annotation.DrawableRes
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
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
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.CardShape
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.Confirm
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.ErrorText
import com.dar3kdev.nuvora.design.Folded
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.MoneyField
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.NoteField
import com.dar3kdev.nuvora.design.OptionalDateField
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.SectionHeader
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.design.SymbolButton
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.design.Total
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketInput
import com.dar3kdev.nuvora.domain.PocketMove
import com.dar3kdev.nuvora.domain.PocketMoveType
import com.dar3kdev.nuvora.domain.PocketMovement
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.rules.checkPocket
import com.dar3kdev.nuvora.domain.rules.formatDay
import com.dar3kdev.nuvora.domain.rules.formatDayOfMonth
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.domain.rules.formatPercent
import com.dar3kdev.nuvora.domain.rules.goalPercent
import com.dar3kdev.nuvora.domain.rules.parsePercent
import com.dar3kdev.nuvora.feature.shared.Asked
import com.dar3kdev.nuvora.feature.shared.Change
import com.dar3kdev.nuvora.feature.shared.Missing
import com.dar3kdev.nuvora.feature.shared.NoAccounts
import com.dar3kdev.nuvora.feature.shared.PocketBox
import com.dar3kdev.nuvora.feature.shared.PocketLooks
import com.dar3kdev.nuvora.feature.shared.Write
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.feature.shared.rememberRecord
import com.dar3kdev.nuvora.feature.shared.toneAt
import com.dar3kdev.nuvora.feature.shared.toneOf
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate

private val Book.canCreatePocket get() = openAccounts.any { it.type != AccountType.Card }

@Composable
fun PocketsHeader(book: Book?, onOpen: (Screen) -> Unit) {
    val current = book?.pockets.orEmpty().filter { it.status != PocketStatus.Archived }
    SectionHeader("Cajitas") {
        if (current.isNotEmpty() && book?.canCreatePocket == true) SecondButton("Crear") { onOpen(Screen.PocketEditor()) }
    }
    if (current.isNotEmpty()) Total("Apartado en cajitas", current.sumOf(Pocket::balance))
}

fun LazyListScope.pockets(book: Book, onOpen: (Screen) -> Unit) {
    val (archived, current) = book.pockets.partition { it.status == PocketStatus.Archived }
    val canCreate = book.canCreatePocket
    if (current.isEmpty()) {
        item("empty") {
            Empty(
                "Aparta dinero para lo que quieres",
                if (canCreate) "Una cajita se llena poco a poco hasta su meta. El dinero sigue en tu cuenta, pero deja de contar como libre para gastar."
                else "Primero crea la cuenta donde está ese dinero.",
                if (canCreate) "Crear cajita" else "Crear cuenta",
                picture = { PocketBox("", 40, 100, toneAt(0), 124.dp, Modifier.width(128.dp)) },
            ) { onOpen(if (canCreate) Screen.PocketEditor() else Screen.AccountEditor()) }
        }
    } else {
        item("boxes") { PocketBoxes(current, onOpen) }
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

/** Two in a row on a phone, and more where they fit. */
@Composable
private fun PocketBoxes(pockets: List<Pocket>, onOpen: (Screen) -> Unit) = BoxWithConstraints {
    val columns = if (maxWidth < 560.dp) 2 else 3
    // The same one under all of them says nothing.
    val sameAccount = pockets.distinctBy(Pocket::accountId).size == 1
    Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
        for (row in pockets.chunked(columns)) {
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                for (one in row) {
                    PocketTile(one, toneOf(one.id, pockets), !sameAccount, Modifier.weight(1f)) { onOpen(Screen.Pocket(one.id)) }
                }
                repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun PocketTile(pocket: Pocket, tone: Float, showsAccount: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val status = pocket.status.label.takeIf { pocket.status != PocketStatus.Active }
    val notes = listOfNotNull(pocket.accountName.takeIf { showsAccount }, status)
    Column(
        // Not clipped: the open lid goes over its place.
        modifier.clickable(role = Role.Button, onClick = onClick),
        Arrangement.spacedBy(12.dp),
    ) {
        PocketBox(pocket.id, pocket.balance, pocket.goalAmount, tone, 124.dp)
        Column {
            Text(pocket.name, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(money(pocket.balance), maxLines = 1, style = MaterialTheme.typography.labelLarge)
            Quiet(goalText(pocket) ?: "Sin meta")
            if (notes.isNotEmpty()) Quiet(notes.joinToString(", "))
        }
    }
}

/** "30 % de $ 5.000.000", or nothing for a pocket without a goal. */
@Composable
private fun goalText(pocket: Pocket): String? =
    pocket.goalAmount?.let { "${goalPercent(pocket.balance, it)} % de ${money(it)}" }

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
    write: Write,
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
                    SecondButton(label, enabled = !form.saving) {
                        write("Cajita ${status.label.lowercase()}", {}) { setStatus(id, status) }
                    }
                }
                // One that has held money keeps its history: it can only be archived.
                if (movements?.isEmpty() == true) {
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

@Composable
fun PocketEditor(
    pocket: Pocket?,
    accounts: List<Account>,
    form: FormState,
    write: Write,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
    /** A new one is empty: the next thing to do is to put money in it. */
    onCreated: (id: String) -> Unit = { onBack() },
) {
    val record = rememberRecord(pocket?.id)
    val holders = accounts.filter { it.type != AccountType.Card }
    if (record.isNew && holders.isEmpty()) {
        Page("Nueva cajita", onBack) {
            NoAccounts("Las cajitas apartan dinero de una cuenta de efectivo, banco o ahorros.", onOpen)
        }
        return
    }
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
            if (record.isNew) {
                write("Cajita creada. Ya puedes hacer tu primer aporte", { onCreated(record.id) }) { save(record, input) }
            } else write("Cajita actualizada", onBack) { save(record, input) }
        },
        onBack = onBack,
    ) {
        TextField("Nombre", name, { name = it }, max = 40, example = "Ej. Viaje a San Andrés", focused = record.isNew)
        if (record.isNew) {
            Choices(
                "¿En qué cuenta está el dinero?",
                "El dinero sigue en la cuenta, apartado. Luego no se puede cambiar.",
            ) {
                for (one in holders) Choice(one.name, one.id == accountId) { accountId = one.id }
            }
        }
        MoneyField("Meta (opcional)", goal, { goal = it }, hint = "Cuánto quieres reunir")
        Folded("Más opciones", "Fecha límite, descripción y aportes automáticos") {
            OptionalDateField("Fecha límite (opcional)", deadline) { deadline = it }
            TextField("Descripción (opcional)", description, { description = it }, max = 200, example = "Para qué estás ahorrando")
            MoneyField("Aporte fijo cada mes", auto, { auto = it }, hint = null)
            if (auto > 0) TextField("Día del aporte", autoDay, { autoDay = it }, max = 2, number = true, hint = "Entre 1 y 28. Se hace al abrir Nuvora ese día o después, si la cuenta tiene saldo")
            TextField(
                "Porcentaje de cada ingreso", part, { part = it }, max = 5, decimal = true,
                hint = "De cada ingreso que registres en la cuenta, esta parte pasa a la cajita", example = "Ej. 12,5",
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
                PocketMoveType.Deposit -> "Aporte guardado: ${formatMoney(amount)} en ${pocket.name}"
                PocketMoveType.Withdrawal -> "Retiro guardado: ${formatMoney(amount)} de ${pocket.name}"
                PocketMoveType.Transfer -> "Traslado guardado: ${formatMoney(amount)} de ${pocket.name}"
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
