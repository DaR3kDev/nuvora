package com.dar3kdev.nuvora.notices

import com.dar3kdev.nuvora.Announced
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.Frequency
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Recurring
import com.dar3kdev.nuvora.domain.Streak
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.shouldAnnounce
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PlanTest {
    private val now = LocalDateTime.of(2026, 12, 29, 14, 30)
    private fun at(day: Int, hour: Int, month: Int = 12, year: Int = 2026) =
        LocalDateTime.of(year, month, day, hour, 0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()

    private val Notice.time get() = Instant.ofEpochMilli(at).atZone(ZoneId.systemDefault()).toLocalDateTime()
    private val Notice.day get() = ChronoUnit.DAYS.between(now.toLocalDate(), time.toLocalDate()).toInt()
    private fun daily(streak: Streak) = inOrder(dailyNotices(20, 3, streak, now), now)

    @Test
    fun `spreads the notices of a day apart from the chosen hour`() {
        for (hour in dailyHours) for (times in 1..3) {
            val hours = hoursOf(hour, times)
            assertEquals(times, hours.size)
            assertTrue(hour in hours)
            assertTrue(hours.zipWithNext().all { (a, b) -> b - a >= 4 })
        }
    }

    @Test
    fun `remembers today only if nothing was written down`() {
        // The ones of the morning already passed.
        assertEquals(listOf(20), daily(Streak(0, false)).filter { it.day == 0 }.map { it.time.hour })
        assertEquals(emptyList<Notice>(), daily(Streak(0, true)).filter { it.day == 0 })
    }

    @Test
    fun `changes what it says, and insists less and less`() {
        val notices = daily(Streak(0, false))
        assertTrue(notices.filter { it.day < 7 }.zipWithNext().none { (a, b) -> a.title == b.title })
        fun faces(day: Int) = notices.filter { it.day == day }.map(Notice::face)
        assertEquals(List(3) { Face.Hello }, faces(1))
        assertEquals(List(3) { Face.Waiting }, faces(2))
        assertEquals(List(3) { Face.Asleep }, faces(5))
        assertEquals(emptyList<Face>(), faces(8))
        assertEquals(listOf(1, 1, 1, 1), listOf(10, 14, 21, 30).map { faces(it).size })
    }

    @Test
    fun `warns of the end of a streak once, in the last notice of the day it would end`() {
        fun warned(streak: Streak) = daily(streak).filter { "racha" in it.title }.map { Triple(it.title, it.day, it.time.hour) }
        assertEquals(listOf(Triple("No pierdas tu racha de 5 días", 0, 20)), warned(Streak(5, false)))
        assertEquals(listOf(Triple("No pierdas tu racha de 6 días", 1, 20)), warned(Streak(6, true)))
        // One day is not a streak yet.
        assertEquals(emptyList<Any>(), warned(Streak(1, true)))
    }

    @Test
    fun `tells once that a budget is close, and once that it went over`() {
        val month = Month("2026-12")
        fun tell(spent: Long, told: Map<String, Long> = emptyMap(), time: LocalDateTime = now) =
            budgetNotices(listOf(Budget("mercado-1234", "Mercado", 100, spent)), month, told, time)
                .let { (notices, next) -> inOrder(notices, time) to next }
        assertEquals(emptyList<Notice>(), tell(79).first)
        val (close, told) = tell(80)
        assertEquals("Mercado va llegando a su tope" to at(30, 9), close.single().run { title to this.at })
        // Opening the app again leaves it at the same time, and not again once it was told.
        assertEquals(1, tell(85, told, now.withHour(23)).first.size)
        val later = LocalDateTime.of(2026, 12, 30, 10, 0)
        assertEquals(emptyList<Notice>(), tell(85, told, later).first)
        assertEquals("Mercado pasó su tope", tell(101, told, later).first.single().title)
        // Another month starts from zero.
        assertEquals(emptyMap<String, Long>(), budgetNotices(emptyList(), Month("2027-01"), told, later).second)
    }

    @Test
    fun `tells how the month went the morning after it ends`() {
        val first = inOrder(monthEndNotices(Month("2026-12")), now).first()
        assertEquals("Así te fue en diciembre" to at(1, 9, 1, 2027), first.title to first.at)
        // Who opens the app before nine that day still receives it.
        val early = LocalDateTime.of(2027, 1, 1, 7, 0)
        assertEquals("Así te fue en diciembre", inOrder(monthEndNotices(Month("2027-01")), early).first().title)
        assertEquals(at(25, 9, 1, 2027), inOrder(monthEndNotices(Month("2027-01~25")), now).first().at)
    }

    @Test
    fun `keeps what comes first`() {
        val many = (0 until 80).map { Notice("$it", "", Face.Hello, Place(), at(1, 1, 1, 2028) - it) }
        val kept = inOrder(many, now)
        assertEquals(60 to "79", kept.size to kept.first().title)
    }

    @Test
    fun `tells what has to be paid the day before, and nothing that is already paid`() {
        val debt = Debt("d", DebtKind.Owe, "Luis", 100, null, "2026-12-01", "2026-12-31", "", 0, emptyList())
        val card = Account("v", "Visa", AccountType.Card, 0, 0, 0, false, paymentDay = 31)
        val rent = Recurring(
            "r", MovementType.Expense, 1, "2026-12-31", "", "a", "", "c", "Vivienda", "", Frequency.Monthly, true, "2026-01-31",
        )
        val told = paymentNotices(
            listOf(rent, rent.copy(active = false), rent.copy(type = MovementType.Income)),
            listOf(debt, debt.copy(paid = 100), debt.copy(dueDate = null), debt.copy(dueDate = "2026-12-29")),
            listOf(card, card.copy(archived = true), card.copy(paymentDay = null)),
            "2026-12-29",
        ).filter { it in inOrder(listOf(it), now) }
        assertEquals(
            listOf(
                "Mañana: Vivienda" to "2026-12-30", "Mañana: Vivienda" to "2027-01-30",
                // February does not have a 31.
                "Mañana: Vivienda" to "2027-02-27",
                "Mañana vence tu deuda con Luis" to "2026-12-30",
                "Mañana es el día de pago de Visa" to "2026-12-30", "Mañana es el día de pago de Visa" to "2027-01-30",
                "Mañana es el día de pago de Visa" to "2027-02-27",
            ),
            told.map { it.title to "${it.time.toLocalDate()}" },
        )
    }

    @Test
    fun `announces a version once a day, and never at night`() {
        val last = Announced("2.3.0", at(29, 10))
        assertTrue(shouldAnnounce("2.3.0", null, at(29, 10), 10))
        assertTrue(!shouldAnnounce("2.3.0", null, at(29, 3), 3))
        assertTrue(!shouldAnnounce("2.3.0", null, at(29, 21), 21))
        assertTrue(!shouldAnnounce("2.3.0", last, at(29, 16), 16))
        assertTrue(shouldAnnounce("2.3.0", last, at(30, 9), 9))
        assertTrue(shouldAnnounce("2.3.1", last, at(29, 16), 16))
    }
}
