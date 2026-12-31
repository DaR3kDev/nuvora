package com.dar3kdev.nuvora.domain.rules

import java.time.LocalDate
import java.time.YearMonth
import java.time.temporal.ChronoUnit

private val writtenMonth = Regex("([0-9]{4})-(0[1-9]|1[0-2])(?:~(0[2-9]|[12][0-9]|3[01]))?")

/** Written YYYY-MM, and YYYY-MM~DD for who starts it on another day, such as payday. */
private data class Named(val month: YearMonth, val start: Int) {
    /** Paid from the 16 on, the money is for the month that comes: it takes the name of that one. */
    val firstDay: LocalDate get() = (if (start > 15) month.minusMonths(1) else month).day(start)
    val lastDay: LocalDate get() = shift(1).firstDay.minusDays(1)

    fun shift(months: Int) = copy(month = month.plusMonths(months.toLong()))

    override fun toString() = if (start == 1) "$month" else "$month~${"$start".padStart(2, '0')}"
}

private fun readMonth(text: String): Named? {
    val (year, month, start) = writtenMonth.matchEntire(text)?.destructured ?: return null
    return Named(YearMonth.of(year.toInt(), month.toInt()), start.ifEmpty { "1" }.toInt())
}

/** The month a day belongs to, when they start on `start`. Empty if the day does not exist. */
fun monthAt(day: String, start: Int): String {
    val one = readDay(day) ?: return ""
    val month = Named(YearMonth.from(one), start.coerceIn(1, 31))
    return when {
        one < month.firstDay -> month.shift(-1)
        one <= month.lastDay -> month
        else -> month.shift(1)
    }.toString()
}

/** Another month with the same start. One that cannot be read stays as it is. */
fun shiftMonth(month: String, by: Int): String = readMonth(month)?.shift(by)?.toString() ?: month

/** First and last day of a month. Empty if it cannot be read. */
fun rangeOf(month: String): List<String> =
    readMonth(month)?.run { listOf("$firstDay", "$lastDay") }.orEmpty()

/** "Diciembre 2026" */
fun formatMonth(month: String): String {
    val one = readMonth(month)?.month ?: return month
    return "${monthName(one.monthValue).replaceFirstChar(Char::uppercaseChar)} ${one.year}"
}

/** "Del 25 de diciembre al 24 de enero", for the months that do not start on the 1. */
fun formatRange(month: String): String? =
    readMonth(month)?.takeIf { it.start > 1 }?.run { "Del ${firstDay.inWords()} al ${lastDay.inWords()}" }

/** Of a month, counting today. 0 for the ones that are not the current one. */
fun daysLeft(month: String, today: String): Int {
    val one = readMonth(month) ?: return 0
    val now = readDay(today) ?: return 0
    return if (now in one.firstDay..one.lastDay) ChronoUnit.DAYS.between(now, one.lastDay).toInt() + 1 else 0
}
