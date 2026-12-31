package com.dar3kdev.nuvora.widgets

import com.dar3kdev.nuvora.design.Accent
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.Recurring
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.domain.Summary
import com.dar3kdev.nuvora.domain.leftOf
import com.dar3kdev.nuvora.domain.rules.formatDayOfMonth
import com.dar3kdev.nuvora.domain.rules.goalPercent
import com.dar3kdev.nuvora.domain.rules.nextDay
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.Section
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.time.format.TextStyle
import java.util.Locale
import kotlinx.serialization.Serializable

/** What each widget may show on the first screen of the phone. */
enum class Topic(val label: String, val detail: String) {
    Balance("Libre para gastar", "Lo que no está en cajitas, y lo que hay en cada cajita."),
    Payments("Próximos pagos", "Lo que se repite, tus deudas y tus tarjetas."),
    Salary("Reparto del salario", "Cuánto aportar o gastar en cada parte y cómo vas."),
    Expenses("Gastos del mes", "El total y cuánto te queda en las categorías con más gasto."),
    Goals("Metas de ahorro", "El avance de cada cajita con meta."),
    Favorites("Cajitas favoritas", "El saldo de las cajitas que elijas."),
}

/** Nothing is shown until the person asks for it. The choice belongs to one user. */
@Serializable
data class WidgetSettings(val userId: String, val shown: Set<Topic> = emptySet(), val favorites: Set<String> = emptySet())

/** All a widget receives: texts that are ready to draw, and nothing that is not on it. */
@Serializable
data class WidgetContent(
    val title: String,
    val note: String,
    val place: Place,
    val amount: String? = null,
    /** How much of the money in the accounts is free. */
    val share: Share? = null,
    val lines: List<Line> = emptyList(),
    /** With the button to write down an expense. */
    val canAdd: Boolean = false,
) {
    /** `part` goes from 0 to 1. */
    @Serializable
    data class Share(val part: Float, val text: String)

    @Serializable
    data class Line(
        val name: String,
        /** At its side: only a figure, so that it fits. */
        val detail: String,
        val place: Place,
        val part: Float? = null,
        /** Below, in smaller letters. */
        val hint: String? = null,
        /** It went over what was planned, or it is late. */
        val warns: Boolean = false,
    )
}

/** All the widgets, as they are now. */
@Serializable
data class Board(val accent: Accent, val hidden: Boolean, val contents: Map<Topic, WidgetContent>)

private const val TOP_CATEGORIES = 3

/** Every line makes the widget heavier to send, and few of them fit. */
private const val MAX_LINES = 6

private fun message(topic: Topic, note: String, place: Place) = WidgetContent(topic.label, note, place)
private fun placeOf(screen: Screen) = Place(screen = screen)

fun signedOut(topic: Topic) = message(topic, "Toca para entrar en Nuvora", Place(Section.Home))
fun turnedOff(topic: Topic) = message(topic, "Toca para elegir qué muestra", placeOf(Screen.Widgets))

/** The amounts were hidden, and there is no connection to draw it again. */
fun covered(topic: Topic) = message(topic, "Toca para abrir Nuvora", Place(Section.Home))

/** The first lines, and how many were left out. */
private fun fit(lines: List<WidgetContent.Line>, place: Place): List<WidgetContent.Line> {
    if (lines.size <= MAX_LINES) return lines
    val shown = lines.take(MAX_LINES - 1)
    return shown + WidgetContent.Line("Ver ${lines.size - shown.size} más", "", place)
}

/** "Al 29 de diciembre, 14:05" */
private fun updated(now: LocalDateTime): String {
    val day = "${now.toLocalDate()}"
    return "Al ${formatDayOfMonth(day, day)}, ${now.format(DateTimeFormatter.ofPattern("HH:mm"))}"
}

/** "lunes 29 de diciembre" */
private fun weekday(day: String): String {
    val name = LocalDate.parse(day).dayOfWeek.getDisplayName(TextStyle.FULL, Locale.forLanguageTag("es"))
    return "$name ${formatDayOfMonth(day, day)}"
}

/** Writes the widgets. `money` writes the amounts, so they are hidden when the app hides them. */
class WidgetWriter(private val now: LocalDateTime, private val money: (Long) -> String) {
    /** What is free, how much of the total it is, and then what each pocket holds. */
    fun balance(summary: Summary, pockets: List<Pocket>) = WidgetContent(
        Topic.Balance.label, updated(now), Place(Section.Home), money(summary.available),
        // Without pockets all of it is free, and there is nothing to compare.
        if (summary.balance > 0 && summary.reserved > 0) {
            WidgetContent.Share(
                (summary.available.toFloat() / summary.balance).coerceIn(0f, 1f), "De ${money(summary.balance)} en tus cuentas",
            )
        } else null,
        fit(
            pockets.filter { it.status != PocketStatus.Archived }.sortedByDescending(Pocket::balance).map(::lineOf),
            Place(Section.Pockets),
        ),
        canAdd = true,
    )

    private fun lineOf(pocket: Pocket) = WidgetContent.Line(pocket.name, money(pocket.balance), placeOf(Screen.Pocket(pocket.id)))

    /**
     * What has to be paid, from the first one. With the date and not "mañana": the widget may be read
     * days after it was drawn.
     */
    fun payments(recurring: List<Recurring>, debts: List<Debt>, accounts: List<Account>): WidgetContent {
        val today = "${now.toLocalDate()}"
        val repeated = recurring.filter { it.type == MovementType.Expense && it.active }.map {
            it.date to WidgetContent.Line(it.note.ifEmpty { it.categoryName }, money(it.amount), placeOf(Screen.RecurringList))
        }
        val owed = debts.filter { it.kind == DebtKind.Owe && it.left > 0 }.mapNotNull { debt ->
            debt.dueDate?.let { it to WidgetContent.Line(debt.person, money(debt.left), placeOf(Screen.Debt(debt.id))) }
        }
        // Without a figure: how much to pay depends on every purchase, and its screen says it.
        val cards = accounts.filter { it.type == AccountType.Card && !it.archived && it.balance < 0 }.mapNotNull { card ->
            val day = nextDay(card.paymentDay ?: return@mapNotNull null, "${now.toLocalDate().minusDays(1)}")
            day to WidgetContent.Line(card.name, "Tarjeta", placeOf(Screen.Account(card.id)))
        }
        val lines = (repeated + owed + cards).sortedBy { it.first }.map { (day, line) ->
            val late = day < today
            line.copy(hint = if (late) "Venció el ${weekday(day)}" else weekday(day).replaceFirstChar(Char::uppercase), warns = late)
        }
        if (lines.isEmpty()) return message(Topic.Payments, "No tienes pagos con fecha", placeOf(Screen.RecurringList))
        return WidgetContent(Topic.Payments.label, updated(now), Place(Section.Home), lines = fit(lines, Place(Section.Home)))
    }

    fun salary(salary: SalaryMonth, month: Month): WidgetContent {
        if (salary.plan == null) return message(Topic.Salary, "Toca para repartir tu salario", placeOf(Screen.SalaryEditor))
        if (salary.total == 0L) return message(Topic.Salary, "Toca para escribir tu salario", placeOf(Screen.SalaryEditor))
        val place = placeOf(Screen.Salary)
        val lines = salary.parts.map {
            WidgetContent.Line(it.name, money(it.assigned), place, it.part, leftOf(it, money), it.exceeded)
        }
        return WidgetContent("Reparto de ${month.title.lowercase()}", updated(now), place, lines = fit(lines, place))
    }

    /** What was spent and, in the categories that have a budget, what is left of it. */
    fun expenses(summary: Summary, budgets: List<Budget>, month: Month): WidgetContent {
        val place = Place(Section.Movements)
        val lines = summary.expensesByCategory.take(TOP_CATEGORIES).map { spent ->
            val budget = budgets.find { it.id == spent.id }
            WidgetContent.Line(
                spent.name, money(spent.total), place, budget?.part, budget?.let { leftOf(it, money) }, budget?.exceeded == true,
            )
        }
        val title = "Gastos de ${month.title.lowercase()}"
        return WidgetContent(title, updated(now), place, money(summary.expense), lines = lines, canAdd = true)
    }

    fun goals(pockets: List<Pocket>): WidgetContent {
        val lines = pockets.filter { it.status == PocketStatus.Active || it.status == PocketStatus.Paused }.mapNotNull {
            val goal = it.goalAmount ?: return@mapNotNull null
            val percent = goalPercent(it.balance, goal)
            WidgetContent.Line(
                it.name, "$percent %", placeOf(Screen.Pocket(it.id)), percent / 100f, "${money(it.balance)} de ${money(goal)}",
            )
        }
        val place = Place(Section.Pockets)
        if (lines.isEmpty()) return message(Topic.Goals, "Aún no tienes cajitas con meta", place)
        return WidgetContent(Topic.Goals.label, updated(now), place, lines = fit(lines, place))
    }

    fun favorites(pockets: List<Pocket>, ids: Set<String>): WidgetContent {
        val lines = pockets.filter { it.id in ids && it.status != PocketStatus.Archived }.map(::lineOf)
        if (lines.isEmpty()) return message(Topic.Favorites, "Toca para elegir tus cajitas", placeOf(Screen.Widgets))
        val place = Place(Section.Pockets)
        return WidgetContent(Topic.Favorites.label, updated(now), place, lines = fit(lines, place))
    }
}
