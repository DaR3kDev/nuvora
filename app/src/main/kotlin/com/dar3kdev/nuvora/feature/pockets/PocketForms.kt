package com.dar3kdev.nuvora.feature.pockets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.Folded
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.MoneyField
import com.dar3kdev.nuvora.design.NoteField
import com.dar3kdev.nuvora.design.OptionalDateField
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketInput
import com.dar3kdev.nuvora.domain.PocketMove
import com.dar3kdev.nuvora.domain.PocketMoveType
import com.dar3kdev.nuvora.domain.rules.checkPocket
import com.dar3kdev.nuvora.domain.rules.formatMoney
import com.dar3kdev.nuvora.domain.rules.formatPercent
import com.dar3kdev.nuvora.domain.rules.parsePercent
import com.dar3kdev.nuvora.feature.shared.NoAccounts
import com.dar3kdev.nuvora.feature.shared.rememberRecord
import com.dar3kdev.nuvora.navigation.Screen

@Composable
fun PocketEditor(
    pocket: Pocket?,
    accounts: List<Account>,
    form: FormState,
    onSave: (Record, PocketInput) -> Unit,
    onOpen: (Screen) -> Unit,
    onBack: () -> Unit,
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
            onSave(record, input)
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
fun PocketMoveEditor(
    screen: Screen.PocketMove,
    book: Book,
    form: FormState,
    onSave: (id: String, Pocket, PocketMove) -> Unit,
    onBack: () -> Unit,
) {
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
            onSave(record.id, pocket, input)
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
