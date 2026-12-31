package com.dar3kdev.nuvora.domain.rules

import java.time.DateTimeException
import java.time.LocalDate
import java.time.YearMonth

private val months = listOf(
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
)
private val weekdays = listOf("Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo")

internal fun monthName(month: Int) = months[month - 1]

private val writtenDay = Regex("20[0-9]{2}-[0-9]{2}-[0-9]{2}")

/** Only YYYY-MM-DD, of this century, and only if it exists. */
internal fun readDay(text: String): LocalDate? =
    if (!writtenDay.matches(text)) null
    else try {
        LocalDate.parse(text)
    } catch (_: DateTimeException) {
        null
    }

/** A day of a month, or its last one when the month is shorter. */
internal fun YearMonth.day(day: Int): LocalDate = atDay(day.coerceAtMost(lengthOfMonth()))

internal fun LocalDate.inWords() = "$dayOfMonth de ${monthName(monthValue)}"

/** "26 de diciembre". Adds any year that is not the one of `today`. */
fun formatDayOfMonth(day: String, today: String): String {
    val one = readDay(day) ?: return day
    return if (readDay(today)?.year == one.year) one.inWords() else "${one.inWords()} de ${one.year}"
}

/** "Viernes 25 de diciembre". Adds any year that is not the one of `today`. */
fun formatDay(day: String, today: String): String {
    val one = readDay(day) ?: return day
    val now = readDay(today) ?: return day
    return when (one) {
        now -> "Hoy"
        now.minusDays(1) -> "Ayer"
        else -> "${weekdays[one.dayOfWeek.ordinal]} ${formatDayOfMonth(day, today)}"
    }
}

/**
 * The first date after `after` of something that started on `start`: "weekly", "fortnight", "monthly"
 * or "yearly". Counting from the start keeps a 31 as the end of every month, instead of moving to the
 * 28 after February. A day that cannot be read leaves `after` as it is.
 */
fun nextDate(start: String, frequency: String, after: String): String {
    val first = readDay(start) ?: return after
    val last = readDay(after) ?: return after
    if (first > last) return start
    val month = YearMonth.from(last)
    val candidates = when (frequency) {
        "weekly" -> listOf(last.plusDays(7 - (last.toEpochDay() - first.toEpochDay()) % 7))
        // How salaries are paid in Colombia: the 15th and the last day.
        "fortnight" -> listOf(month.day(15), month.day(31), month.plusMonths(1).day(15))
        "yearly" -> List(2) { YearMonth.of(last.year + it, first.monthValue).day(first.dayOfMonth) }
        else -> List(2) { month.plusMonths(it.toLong()).day(first.dayOfMonth) }
    }
    return candidates.first { it > last }.toString()
}

/** The next time a day of the month comes after `date`. */
fun nextDay(day: Int, date: String): String {
    val from = readDay(date) ?: return date
    val month = YearMonth.from(from)
    return (month.day(day).takeIf { it > from } ?: month.plusMonths(1).day(day)).toString()
}
