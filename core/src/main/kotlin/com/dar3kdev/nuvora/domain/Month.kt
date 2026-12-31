package com.dar3kdev.nuvora.domain

import com.dar3kdev.nuvora.domain.rules.formatMonth
import com.dar3kdev.nuvora.domain.rules.formatRange
import com.dar3kdev.nuvora.domain.rules.monthAt
import com.dar3kdev.nuvora.domain.rules.shiftMonth
import java.time.LocalDate
import kotlinx.serialization.Serializable

/** As the server asks for it: "2026-12", or "2026-12~25" for who starts it on another day. */
@Serializable
@JvmInline
value class Month(val key: String) {
    /** "Diciembre 2026" */
    val title: String get() = formatMonth(key)

    /** "Del 25 de noviembre al 24 de diciembre", or nothing when it is a month of the calendar. */
    val range: String? get() = formatRange(key)

    fun shift(months: Int) = Month(shiftMonth(key, months))

    companion object {
        /** The one a day belongs to. */
        fun of(day: LocalDate, start: Int) = Month(monthAt("$day", start))
    }
}

/** "diciembre" */
fun nameOf(month: Month) = month.title.substringBefore(' ').lowercase()
