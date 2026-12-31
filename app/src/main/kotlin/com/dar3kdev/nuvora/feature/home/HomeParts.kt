package com.dar3kdev.nuvora.feature.home

import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.design.CardBox
import com.dar3kdev.nuvora.design.CardShape
import com.dar3kdev.nuvora.design.Icons
import com.dar3kdev.nuvora.design.MainButton
import com.dar3kdev.nuvora.design.MoneyRow
import com.dar3kdev.nuvora.design.Mood
import com.dar3kdev.nuvora.design.Part
import com.dar3kdev.nuvora.design.Quiet
import com.dar3kdev.nuvora.design.RabbitCard
import com.dar3kdev.nuvora.design.SecondButton
import com.dar3kdev.nuvora.design.Stops
import com.dar3kdev.nuvora.design.Symbol
import com.dar3kdev.nuvora.design.TwoAnswers
import com.dar3kdev.nuvora.design.yields
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.domain.Streak
import com.dar3kdev.nuvora.domain.nameOf
import com.dar3kdev.nuvora.domain.rules.count
import com.dar3kdev.nuvora.feature.shared.BudgetProgress
import com.dar3kdev.nuvora.feature.shared.PartProgress
import com.dar3kdev.nuvora.feature.shared.icon
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.platform.Shortcut

/** What the first screen shows apart from the money. Each part is left out while it is not known. */
class HomeExtras(
    val budgets: List<Budget>? = null,
    val salary: SalaryMonth? = null,
    val streak: Streak? = null,
    /** The month that just ended, to see how it went. */
    val closed: Month? = null,
    val guide: Boolean = false,
    /** Whether any was ever written down, not only this month. */
    val hasExpense: Boolean = false,
    /** Whether to ask if the phone may remember things. */
    val offersReminders: Boolean = false,
    /** One of the app that is not installed yet. */
    val newVersion: String? = null,
    val onQuietDay: () -> Unit = {},
    val onClosedSeen: () -> Unit = {},
    val onGuideHidden: () -> Unit = {},
    val onReminders: (Boolean) -> Unit = {},
    val onVersionLater: () -> Unit = {},
)

private const val WEEK = 7

@Composable
fun StreakCard(streak: Streak, enabled: Boolean, onQuietDay: () -> Unit) {
    val (days, done) = streak
    RabbitCard(
        if (done) Mood.Party else if (days > 0) Mood.Waiting else Mood.Hello,
        if (days == 0) "Empieza tu racha hoy" else "Llevas ${count(days, "día", "días")} anotando",
        when {
            done -> if (days == 1) "Mañana anota algo y serán dos" else "Hoy ya está. Nos vemos mañana"
            days == 0 -> "Anota algo cada día y verás crecer el número"
            else -> "Anota algo hoy para no perderla"
        },
    ) {
        // A week at a time: with the flag, another one starts.
        if (days > 0) Stops((days - 1) % WEEK + 1, WEEK)
        if (!done) SecondButton("Hoy no gasté", enabled = enabled, onClick = onQuietDay)
    }
}

@Composable
fun ClosedMonth(month: Month, onSeen: () -> Unit, onOpen: (Screen) -> Unit) = RabbitCard(
    Mood.Party, "Se cerró ${nameOf(month)}", "Mira cuánto te quedó y en qué se fue",
) { TwoAnswers("Ahora no", onSeen, "Ver resumen") { onOpen(Screen.MonthSummary) } }

private class Step(val title: String, val detail: String, val action: String, val done: Boolean, val screen: Screen)

/** What to do first, one thing at a time. */
@Composable
fun FirstSteps(book: Book, hasExpense: Boolean, onHide: () -> Unit, onOpen: (Screen) -> Unit) {
    val colors = MaterialTheme.colorScheme
    val steps = listOf(
        Step(
            "Crea tu primera cuenta",
            "Es un lugar donde tienes dinero. Por ejemplo, Billetera, y escribes cuánto hay en ella",
            "Crear cuenta", book.accounts.isNotEmpty(), Screen.AccountEditor(),
        ),
        Step(
            "Anota tu primer gasto",
            "Por ejemplo, lo que pagaste hoy de almuerzo. Después lo haces con el botón +",
            "Anotar un gasto", hasExpense || book.transactions.isNotEmpty(), Screen.Movement(),
        ),
        Step(
            "Guarda dinero en una cajita",
            "Es como un sobre con nombre. Por ejemplo, Navidad. El dinero no sale de tu cuenta",
            "Crear cajita", book.pockets.isNotEmpty(), Screen.PocketEditor(),
        ),
    )
    val next = steps.indexOfFirst { !it.done }
    if (next < 0) return
    Part("Primeros pasos", if (next > 0) "Ocultar" else null, onHide) {
        CardBox {
            steps.forEachIndexed { index, step ->
                val current = index == next
                Row(Modifier.padding(horizontal = 16.dp, vertical = 10.dp), Arrangement.spacedBy(12.dp)) {
                    Box(
                        Modifier.size(24.dp).clip(CircleShape)
                            .background(if (step.done) colors.primary else if (current) colors.onSurface else colors.surfaceVariant)
                            .semantics { contentDescription = "Paso ${index + 1}" + if (step.done) ", hecho" else "" },
                        Alignment.Center,
                    ) {
                        if (step.done) Symbol(Icons.Check, colors.onPrimary, 16.dp)
                        else Text("${index + 1}", color = if (current) colors.surface else colors.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
                    }
                    Column(Modifier.weight(1f), Arrangement.spacedBy(8.dp)) {
                        Text(step.title, color = if (current) colors.onSurface else colors.onSurfaceVariant)
                        if (current) {
                            Quiet(step.detail)
                            MainButton(step.action, enabled = true) { onOpen(step.screen) }
                        }
                    }
                }
            }
        }
        TextButton({ onOpen(Screen.Help) }) { Text("Cómo funciona Nuvora", color = colors.onSurfaceVariant) }
    }
}

private val Shortcut.screen: Screen
    get() = when (this) {
        Shortcut.Budgets -> Screen.Budgets
        Shortcut.Debts -> Screen.Debts
        Shortcut.Recurring -> Screen.RecurringList
        Shortcut.Transfer -> Screen.Movement(Kind.Transfer)
        Shortcut.Salary -> Screen.Salary
        Shortcut.Compare -> Screen.Compare
        Shortcut.Categories -> Screen.Categories
        Shortcut.Search -> Screen.Search
    }

/** The ones the person chose, in up to three columns. */
@Composable
fun Shortcuts(chosen: List<Shortcut>, onOpen: (Screen) -> Unit) {
    val columns = minOf(3, chosen.size)
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        for (row in chosen.chunked(columns)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                for (one in row) {
                    val touches = remember { MutableInteractionSource() }
                    Surface(
                        onClick = { onOpen(one.screen) },
                        shape = CardShape,
                        color = MaterialTheme.colorScheme.surface,
                        interactionSource = touches,
                        modifier = Modifier.weight(1f).yields(touches),
                    ) {
                        Column(
                            Modifier.heightIn(min = 80.dp).padding(horizontal = 4.dp, vertical = 8.dp),
                            Arrangement.spacedBy(8.dp, Alignment.CenterVertically),
                            Alignment.CenterHorizontally,
                        ) {
                            Symbol(one.icon, MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(
                                one.label, maxLines = 1, overflow = TextOverflow.Ellipsis,
                                textAlign = TextAlign.Center, style = MaterialTheme.typography.bodyMedium,
                            )
                        }
                    }
                }
                repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

/** The ones closest to their limit. */
@Composable
fun HomeBudgets(budgets: List<Budget>, month: Month, onOpen: (Screen) -> Unit) {
    val all = if (budgets.size > 3) "Ver los ${budgets.size}" else "Ver"
    Part("Presupuestos", all, { onOpen(Screen.Budgets) }) {
        CardBox {
            for (one in budgets.sortedByDescending { it.spent.toDouble() / it.limit }.take(3)) {
                BudgetProgress(one, month, Modifier.padding(horizontal = 16.dp, vertical = 10.dp))
            }
        }
    }
}

@Composable
fun HomeSalary(salary: SalaryMonth, onOpen: (Screen) -> Unit) {
    if (salary.plan == null) {
        CardBox {
            MoneyRow("Reparte tu salario", null, detail = "Gastos, moto, ahorro: tú eliges las partes") {
                onOpen(Screen.SalaryEditor)
            }
        }
        return
    }
    val parts = salary.parts
    Part("Reparto del salario", if (parts.size > 4) "Ver las ${parts.size}" else "Ver", { onOpen(Screen.Salary) }) {
        if (salary.total == 0L) Quiet("Escribe tu salario o registra un ingreso para saber cuánto aportar a cada parte.")
        else CardBox {
            for (one in parts.take(4)) PartProgress(one, Modifier.padding(horizontal = 16.dp, vertical = 10.dp))
        }
    }
}

/** Asks once, on the first screen, whether to remember things. Before the phone does. */
@Composable
fun ReminderOffer(onAnswer: (Boolean) -> Unit) = RabbitCard(
    Mood.Hello, "¿Te ayudo a no olvidar nada?",
    "Te aviso para anotar tus gastos, de tus pagos y de cómo cerró el mes",
) { TwoAnswers("Ahora no", { onAnswer(false) }, "Sí, avísame") { onAnswer(true) } }

/** Says on the first screen that there is a new version. */
@Composable
fun UpdateNotice(version: String, onLater: () -> Unit, onOpen: (Screen) -> Unit) = RabbitCard(
    Mood.Party, "Hay una versión nueva de Nuvora", "Mira qué trae la $version e instálala desde aquí",
) { TwoAnswers("Ahora no", onLater, "Ver") { onOpen(Screen.Update) } }
