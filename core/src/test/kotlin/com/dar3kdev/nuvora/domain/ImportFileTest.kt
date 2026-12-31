package com.dar3kdev.nuvora.domain

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ImportFileTest {
    private val accounts = listOf(Account("bank", "Banco", AccountType.Bank, 0, 0, 0, false))
    private val categories = listOf(
        Category("food", "Alimentación", MovementType.Expense, "food"),
        Category("other", "Otros", MovementType.Expense, "other"),
        Category("salary", "Salario", MovementType.Income, "work"),
    )
    private val chosen = ImportChoices("bank", "other", "salary")

    private fun read(text: String): ImportPlan {
        val table = readTable(text)!!
        return toMovements(table, table.columns, accounts, categories, chosen)
    }

    @Test
    fun `reads amounts and dates however they are written`() {
        assertEquals(
            listOf(1_234_568L, 1_234_567, -50_000, -5000, -5000, 35_000, 2, null, null),
            listOf("$ 1.234.567,89", "1,234,567.4", "-50.000", "(5.000)", "5.000-", "35000", "1.5", "", "abc").map(::readAmount),
        )
        assertEquals(
            listOf("2026-01-31", "2026-01-31", "2026-02-01", "2026-01-31", "2026-01-05", null, null),
            listOf("2026-01-31", "31/01/2026", "1/2/26", "20260131", "2026/1/5 10:30", "31/02/2026", "hoy").map { readDay(it) },
        )
    }

    @Test
    fun `reads the file of a bank, with its cover and in the encoding of Windows`() {
        val text = listOf(
            "Banco de Prueba", "Titular: Ana", "Fecha,Descripción,Débito,Crédito,Saldo",
            "02/01/2026,\"Compra \"\"La 14\"\", Cali\",\"45.000,00\",,100", "03/01/2026,Nómina,,\"2.000.000,00\",200", "Total,,1,2,3",
        ).joinToString("\r\n")
        val plan = read(decode(text.toByteArray(Charsets.ISO_8859_1)))
        assertEquals(
            listOf("Expense 45000 2026-01-02 Compra \"La 14\", Cali", "Income 2000000 2026-01-03 Nómina"),
            plan.rows.map { "${it.type} ${it.amount} ${it.date} ${it.note}" },
        )
        assertEquals(listOf(1), plan.skipped.values.toList())
        assertEquals("€ – ñ", decode(byteArrayOf(0x80.toByte(), 0x20, 0x96.toByte(), 0x20, 0xF1.toByte())))
    }

    @Test
    fun `uses the sign, the names it knows and the order of the dates`() {
        val plan = read("Date;Amount;Category\n01/25/2026;-1000;alimentacion\n02/03/2026;-1000;Rara\n02/03/2026;-1000;Rara")
        assertFalse(plan.isUnsigned)
        assertEquals(setOf(MovementType.Expense), plan.uncategorized)
        assertEquals(
            listOf(Triple("2026-01-25", "food", 0), Triple("2026-02-03", "other", 0), Triple("2026-02-03", "other", 1)),
            plan.rows.map { Triple(it.date, it.categoryId, it.copy) },
        )
        assertTrue(read("Fecha;Valor\n2026-01-01;10\n2026-01-02;20").isUnsigned)
        assertNull(readTable("esto no es una tabla"))
        // Without names, the first line is a movement too.
        val bare = readTable("2026-01-01;Pan;-10\n2026-01-02;Leche;-20")!!
        val columns = mapOf(Column.Date to 0, Column.Note to 1, Column.Amount to 2)
        assertEquals(2, toMovements(bare, columns, accounts, categories, chosen).rows.size)
        // What Nuvora downloads has more than incomes and expenses.
        val own = listOf("Gasto", "Ingreso", "Transferencia", "Retiro de cajita", "Abono pagado", "Abono recibido")
            .joinToString("\n", "Fecha;Tipo;Valor\n") { "2026-01-01;$it;10" }
        assertEquals(listOf(MovementType.Expense, MovementType.Income), read(own).rows.map { it.type })
    }

    @Test
    fun `says what is still to be chosen, one thing at a time`() {
        val row = ImportedRow(MovementType.Expense, 1, "2026-01-01", "", "", "")
        fun say(
            vararg uncategorized: MovementType,
            needsAccount: Boolean = false,
            rows: Int = 1,
            columns: Columns = mapOf(Column.Date to 0, Column.Amount to 1),
        ) = missingIn(ImportPlan(List(rows) { row }, emptyMap(), uncategorized.toSet(), needsAccount, false), columns, ImportChoices()).orEmpty()
        assertEquals("", say())
        assertTrue("fecha" in say(columns = emptyMap()))
        assertTrue("valor" in say(columns = mapOf(Column.Date to 0)))
        assertTrue("Ninguna fila" in say(rows = 0))
        assertTrue("cuenta" in say(MovementType.Expense, needsAccount = true))
        assertTrue("gastos" in say(MovementType.Expense))
        assertTrue("ingresos" in say(MovementType.Income))
    }
}
