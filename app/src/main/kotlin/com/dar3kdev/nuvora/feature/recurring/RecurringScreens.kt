package com.dar3kdev.nuvora.feature.recurring

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.Choice
import com.dar3kdev.nuvora.design.Choices
import com.dar3kdev.nuvora.design.DateField
import com.dar3kdev.nuvora.design.Deletion
import com.dar3kdev.nuvora.design.Empty
import com.dar3kdev.nuvora.design.FormPage
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Landscape
import com.dar3kdev.nuvora.design.MoneyField
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Page
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.Scenery
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Segments
import com.dar3kdev.nuvora.design.SwitchRow
import com.dar3kdev.nuvora.design.TextField
import com.dar3kdev.nuvora.design.Title
import com.dar3kdev.nuvora.design.categoryIcon
import com.dar3kdev.nuvora.design.nextDays
import com.dar3kdev.nuvora.domain.Frequency
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Recurring
import com.dar3kdev.nuvora.domain.RecurringInput
import com.dar3kdev.nuvora.domain.rules.checkMovement
import com.dar3kdev.nuvora.domain.rules.formatDayOfMonth
import com.dar3kdev.nuvora.feature.shared.CategoryGrid
import com.dar3kdev.nuvora.feature.shared.NoAccounts
import com.dar3kdev.nuvora.feature.shared.Write
import com.dar3kdev.nuvora.feature.shared.categoriesFor
import com.dar3kdev.nuvora.feature.shared.money
import com.dar3kdev.nuvora.feature.shared.rememberRecord
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate

@Composable
fun RecurringScreen(items: List<Recurring>, onOpen: (Screen) -> Unit, onBack: () -> Unit) {
    val (active, paused) = items.partition(Recurring::active)
    Page("Movimientos que se repiten", onBack) {
        if (items.isEmpty()) {
            Empty(
                "Anótalo una sola vez",
                "Arriendo, servicios, suscripciones o tu salario: Nuvora los registra en su fecha.",
                picture = { Landscape(Scenery.Trail) },
            )
        } else Quiet("Se registran al abrir Nuvora, con la fecha que les toca.")
        if (active.isNotEmpty()) RecurringList(active, onOpen)
        if (paused.isNotEmpty()) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Title("En pausa")
                RecurringList(paused, onOpen)
            }
        }
        SecondButton("Crear") { onOpen(Screen.RecurringEditor()) }
    }
}

@Composable
private fun RecurringList(items: List<Recurring>, onOpen: (Screen) -> Unit) {
    val today = "${LocalDate.now()}"
    CardBox {
        for (one in items) {
            val income = one.type == MovementType.Income
            val often = one.frequency.label
            MoneyRow(
                one.note.ifEmpty { one.categoryName },
                (if (income) "+" else "") + money(one.amount),
                detail = if (one.active) "Próximo: ${formatDayOfMonth(one.date, today)}, ${often.lowercase()}" else often,
                icon = categoryIcon(one.categoryIcon),
                amountColor = MaterialTheme.colorScheme.run { if (income) tertiary else onSurface },
            ) { onOpen(Screen.RecurringEditor(one.id)) }
        }
    }
}

@Composable
fun RecurringEditor(recurring: Recurring?, book: Book, form: FormState, write: Write, onOpen: (Screen) -> Unit, onBack: () -> Unit) {
    val record = rememberRecord(recurring?.id)
    val accounts = book.accounts.filter { !it.archived || it.id == recurring?.accountId }
    if (accounts.isEmpty()) {
        Page("Nuevo que se repite", onBack) { NoAccounts(onOpen = onOpen) }
        return
    }
    var type by rememberSaveable { mutableStateOf(recurring?.type ?: MovementType.Expense) }
    var amount by rememberSaveable { mutableLongStateOf(recurring?.amount ?: 0) }
    var note by rememberSaveable { mutableStateOf(recurring?.note.orEmpty()) }
    var categoryId by rememberSaveable { mutableStateOf(recurring?.categoryId.orEmpty()) }
    var accountId by rememberSaveable {
        mutableStateOf(recurring?.accountId ?: accounts.singleOrNull()?.id.orEmpty())
    }
    var frequency by rememberSaveable { mutableStateOf(recurring?.frequency ?: Frequency.Monthly) }
    var date by rememberSaveable { mutableStateOf(recurring?.date ?: "${LocalDate.now()}") }
    var active by rememberSaveable { mutableStateOf(recurring?.active ?: true) }
    FormPage(
        if (record.isNew) "Nuevo que se repite" else "Editar el que se repite",
        form,
        problem = checkMovement(amount, categoryId, accountId, date, note),
        onSave = {
            val input = RecurringInput(type, amount, categoryId, accountId, date, note.trim(), frequency, active)
            write(if (active) "Movimiento guardado. Nuvora lo anotará en su fecha" else "Movimiento en pausa. No se anotará hasta que lo reanudes", onBack) {
                save(record, input)
            }
        },
        onBack = onBack,
        deletion = if (record.isNew) null else Deletion(
            "¿Dejar de repetir este movimiento?", "Lo que ya se anotó se queda en tus movimientos.",
        ) { write("Ya no se repite", onBack) { deleteRecurring(record.id) } },
    ) {
        MoneyField("Valor", amount, { amount = it }, large = true, focused = record.isNew)
        Segments(listOf(MovementType.Expense, MovementType.Income), type, { if (it == MovementType.Income) "Ingreso" else "Gasto" }) {
            if (it != type) categoryId = ""
            type = it
        }
        TextField("Nombre (opcional)", note, { note = it }, max = 120, hint = "Por ejemplo, Arriendo")
        CategoryGrid(categoriesFor(book, type), categoryId) { categoryId = it }
        Choices("Cuenta") { for (one in accounts) Choice(one.name, one.id == accountId) { accountId = one.id } }
        Choices(
            "Se repite", if (frequency == Frequency.Fortnight) "El 15 y el último día de cada mes." else null,
        ) { for (one in Frequency.entries) Choice(one.label, one == frequency) { frequency = one } }
        DateField(date, if (record.isNew) "Primera fecha" else "Próxima fecha", nextDays()) { date = it }
        if (!record.isNew) {
            CardBox {
                SwitchRow("Activo", active, "En pausa no se anota nada, ni se pone al día después.") { active = it }
            }
        }
    }
}
