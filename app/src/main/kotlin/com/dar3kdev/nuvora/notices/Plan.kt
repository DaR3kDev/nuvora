package com.dar3kdev.nuvora.notices

import androidx.annotation.DrawableRes
import com.dar3kdev.nuvora.R
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Recurring
import com.dar3kdev.nuvora.domain.Streak
import com.dar3kdev.nuvora.domain.rules.nextDay
import com.dar3kdev.nuvora.domain.rules.rangeOf
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.Section
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import kotlinx.serialization.Serializable

enum class Face(@DrawableRes val image: Int) {
    Hello(R.drawable.rabbit_hello), Party(R.drawable.rabbit_party),
    Waiting(R.drawable.rabbit_waiting), Asleep(R.drawable.rabbit_asleep),
}

/** What the phone tells and when. Never with amounts: it is read with the phone locked. */
@Serializable
data class Notice(
    val title: String,
    val body: String,
    val face: Face,
    val place: Place,
    /** Milliseconds since 1970. */
    val at: Long = 0,
    /** A new one takes the place of the one that has the same. */
    val tag: String = title,
)

val dailyHours = listOf(8, 12, 18, 20, 22)

/** What the person wants to be told. It belongs to one user. */
@Serializable
data class ReminderSettings(
    val userId: String,
    /** At what time to remember to write things down. */
    val daily: Int? = null,
    val times: Int = 2,
    val payments: Boolean = false,
    val budgets: Boolean = false,
    val monthEnd: Boolean = false,
) {
    /** What a yes turns on. Each one can be changed later. */
    fun usual() = copy(daily = 20, times = 2, payments = true, budgets = true, monthEnd = true)
}

private const val MORNING = 9

/** How many dates of each payment, in case the app is not opened in a while. */
private const val AHEAD = 3
private const val LIMIT = 60

private fun millisOf(time: LocalDateTime) = time.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()

/** The first ones, in order. */
fun inOrder(notices: List<Notice>, now: LocalDateTime) =
    notices.filter { it.at > millisOf(now) }.sortedBy(Notice::at).take(LIMIT)

// Every day.

/** Every day at first, and then less and less: whoever left does not need a daily one. */
private const val DAYS = 7
private val later = listOf(10, 14, 21, 30)
private val others = listOf(13, 20, 18, 9, 16)
private const val APART = 4

/** The chosen hour, and the others far enough from it. */
fun hoursOf(chosen: Int, times: Int): List<Int> {
    val hours = mutableListOf(chosen)
    for (hour in others) {
        if (hours.size < times && hours.all { Math.abs(it - hour) >= APART }) hours += hour
    }
    return hours.sorted()
}

private val everyDay = listOf(
    "¿Qué gastaste hoy?" to "Anótalo ahora, mientras lo recuerdas.",
    "Un momento para tus cuentas" to "¿Café, bus, mercado? Lo pequeño también cuenta.",
    "El conejo pregunta" to "¿Compraste algo hoy? Anótalo antes de que se te olvide.",
    "Que no se te escape un gasto" to "Piensa en lo que pagaste hoy y anótalo.",
    "Paso a paso se llega a la cima" to "Anota lo de hoy y sigue tu camino.",
    "¿Te entró dinero hoy?" to "Anótalo también, para que tus cuentas cuadren.",
    "Tu yo de fin de mes te lo agradece" to "Anota lo de hoy y sabrás en qué se fue.",
)

private fun waiting(days: Int) = listOf(
    "Hace $days días no pasas por aquí" to "Anota solo lo grande. Con eso basta para retomar.",
    "El conejo te espera en el camino" to "En unos minutos quedas al día.",
    "¿Nos ponemos al día?" to "Empieza por lo último que recuerdes.",
)

private val asleep = listOf(
    "El conejo se quedó dormido" to "Tus cuentas siguen donde las dejaste. Vuelve cuando quieras.",
    "Tus cuentas te extrañan" to "Anota el último gasto que recuerdes y retoma.",
)

/** They are planned again each time the app opens, so each one knows how long it has been. */
fun dailyNotices(hour: Int, times: Int, streak: Streak, now: LocalDateTime): List<Notice> {
    val hours = hoursOf(hour, times)
    val today = now.toLocalDate()

    fun plan(days: Int, one: Int, place: Int): Notice {
        // The last notice of the day when the streak would end.
        val atRisk = streak.days > 1 && days == (if (streak.today) 1 else 0) && one == hours.last()
        val (messages, face) = when {
            days >= 5 -> asleep to Face.Asleep
            days >= 2 -> waiting(days) to Face.Waiting
            else -> everyDay to Face.Hello
        }
        // One after another, so that the notice is never the same as the one before.
        val turn = (today.toEpochDay() + days) * hours.size + place
        val (title, body) = messages[(turn % messages.size).toInt()]
        val at = millisOf(today.plusDays(days.toLong()).atTime(one, 0))
        // On the first screen it is also possible to say that nothing was spent.
        return if (atRisk) {
            Notice(
                "No pierdas tu racha de ${streak.days} días", "Anota algo de hoy. Si no gastaste, dilo en Inicio y también cuenta.",
                Face.Waiting, Place(Section.Home), at, "daily",
            )
        } else Notice(title, body, face, Place(screen = Screen.Movement()), at, "daily")
    }
    // If something was written down today, there is nothing to remember until tomorrow.
    val soon = (0 until DAYS).filterNot { it == 0 && streak.today }
        .flatMap { days -> hours.mapIndexed { place, one -> plan(days, one, place) } }
    return soon + later.map { plan(it, hour, 0) }
}

// Payments.

/** At nine in the morning of the phone, the day before. */
private fun dayBefore(day: String) = millisOf(LocalDate.parse(day).minusDays(1).atTime(MORNING, 0))

private fun ahead(first: String, next: (String) -> String) = generateSequence(first, next).take(AHEAD)

/** What has to be paid, the day before. */
fun paymentNotices(recurring: List<Recurring>, debts: List<Debt>, accounts: List<Account>, today: String): List<Notice> {
    val repeated = recurring.filter { it.type == MovementType.Expense && it.active }.flatMap { one ->
        ahead(one.date) { one.frequency.next(one.startDate, it) }.map { day ->
            Notice(
                "Mañana: ${one.note.ifEmpty { one.categoryName }}", "Se anotará solo cuando abras Nuvora.",
                Face.Hello, Place(screen = Screen.RecurringList), dayBefore(day),
            )
        }
    }
    val dues = debts.mapNotNull { debt ->
        val day = debt.dueDate?.takeIf { debt.left > 0 } ?: return@mapNotNull null
        val title = if (debt.kind == DebtKind.Owe) "Mañana vence tu deuda con ${debt.person}" else "Mañana te paga ${debt.person}"
        Notice(title, "Registra el abono en Deudas y préstamos.", Face.Hello, Place(screen = Screen.Debts), dayBefore(day))
    }
    val cards = accounts.flatMap { card ->
        val payment = card.paymentDay?.takeIf { card.type == AccountType.Card && !card.archived } ?: return@flatMap emptyList<Notice>()
        ahead(nextDay(payment, today)) { nextDay(payment, it) }.toList().map { day ->
            Notice(
                "Mañana es el día de pago de ${card.name}", "Mira en Nuvora si te falta algo por pagar.",
                Face.Hello, Place(Section.Accounts), dayBefore(day),
            )
        }
    }
    return repeated + dues + cards
}

// Budgets.

/**
 * The budgets that are nearly spent, or over. Each one is told once when it gets close and once when
 * it goes over: `told` keeps when, and only for this month. The next morning, because at the moment
 * of spending the form already says it.
 */
fun budgetNotices(
    budgets: List<Budget>,
    month: Month,
    told: Map<String, Long>,
    now: LocalDateTime,
): Pair<List<Notice>, Map<String, Long>> {
    val next = told.filterKeys { it.startsWith("${month.key}:") }.toMutableMap()
    val today = now.toLocalDate().atTime(MORNING, 0)
    val morning = millisOf(if (today > now) today else today.plusDays(1))
    val notices = budgets.filter { it.near || it.exceeded }.map {
        val at = next.getOrPut("${month.key}:${it.id.take(8)}:${if (it.exceeded) "over" else "near"}") { morning }
        val (title, body) =
            if (it.exceeded) "${it.name} pasó su tope" to "Mira en qué se fue y ajusta el resto del mes."
            else "${it.name} va llegando a su tope" to "Todavía estás a tiempo. Mira cuánto te queda por día."
        Notice(title, body, Face.Waiting, Place(screen = Screen.Budgets), at)
    }
    return notices to next
}

// The month.

/** The one before too: its notice arrives a while after this one starts. */
fun monthEndNotices(month: Month): List<Notice> = (-1..1).map(month::shift).map {
    Notice(
        "Así te fue en ${it.title.substringBefore(' ').lowercase()}", "Tu resumen del mes está listo.", Face.Party,
        Place(screen = Screen.MonthSummary), millisOf(LocalDate.parse(rangeOf(it.shift(1).key).first()).atTime(MORNING, 0)),
    )
}
