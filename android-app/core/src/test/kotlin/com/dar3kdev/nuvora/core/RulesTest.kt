package com.dar3kdev.nuvora.core

import com.dar3kdev.nuvora.rules.checkAccount
import com.dar3kdev.nuvora.rules.formatMoney
import com.dar3kdev.nuvora.rules.parsePercent
import com.dar3kdev.nuvora.rules.readMoney
import java.time.LocalDate
import kotlin.test.Test
import kotlin.test.assertEquals

/** The rules have their own tests, in Rust. This is only that Kotlin reaches them. */
class RulesTest {
    @Test
    fun `calls the rules in Rust`() {
        assertEquals("-$\u00A01.200.000", formatMoney(-1_200_000))
        assertEquals(35_000, readMoney("$ 35.000,00"))
        assertEquals(null, parsePercent("doce"))
        assertEquals("Escribe un nombre para la cuenta.", checkAccount(" ", 0, null, null, null))
        val month = Month.of(LocalDate.parse("2026-12-28"), 25)
        assertEquals("2027-01~25", month.key)
        assertEquals("Enero 2027", month.title)
        assertEquals("Del 25 de noviembre al 24 de diciembre", month.shift(-1).range)
    }
}
