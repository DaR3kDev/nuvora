package com.dar3kdev.nuvora.data

import com.dar3kdev.nuvora.domain.AccountInput
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.CategoryInput
import com.dar3kdev.nuvora.domain.DebtInput
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.Frequency
import com.dar3kdev.nuvora.domain.ImportedRow
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.PartKind
import com.dar3kdev.nuvora.domain.PaymentInput
import com.dar3kdev.nuvora.domain.PocketInput
import com.dar3kdev.nuvora.domain.PocketMove
import com.dar3kdev.nuvora.domain.PocketMoveType
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.RecurringInput
import com.dar3kdev.nuvora.domain.SalaryPart
import com.dar3kdev.nuvora.domain.SalaryPlan
import com.dar3kdev.nuvora.domain.SearchQuery
import com.dar3kdev.nuvora.domain.Streak
import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.domain.TransferInput
import java.net.HttpURLConnection
import java.net.URI
import java.time.LocalDate
import java.util.UUID
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlinx.coroutines.runBlocking
import org.junit.jupiter.api.Assumptions.assumeTrue

/** Against `nuvora-api`, running on this computer with a database to try things. */
class LocalServerTest {
    private val server = System.getenv("NUVORA_TEST_SERVER").orEmpty()
    private val today = LocalDate.now().toString()

    private fun new() = Record(UUID.randomUUID().toString(), isNew = true)

    @Test
    fun `does everything the app does`() = runBlocking<Unit> {
        assumeTrue(server.startsWith("http://localhost:"), "NUVORA_TEST_SERVER is not set")
        val name = "kt${UUID.randomUUID().toString().take(8)}"
        signUp(name)
        val api = NuvoraApi(server, MemoryStore())
        assertFailsWith<ApiException> { api.signIn(name, "otra-clave") }
        api.signIn(name, "clave-de-prueba")
        assertEquals(name, api.user().name)
        val month = Month.of(LocalDate.now(), api.user().monthStart ?: 1)
        assertEquals(0, api.summary(month).accountCount)

        // Accounts.
        val (bank, cash) = new() to new()
        api.save(bank, AccountInput("Banco", AccountType.Bank, 100_000))
        api.save(cash, AccountInput("Bolsillo", AccountType.Cash, 0))
        api.save(cash.copy(isNew = false), AccountInput("Efectivo", AccountType.Cash, 5_000))
        assertEquals(listOf("Banco" to 100_000L, "Efectivo" to 5_000L), api.accounts().map { it.name to it.balance })

        // An expense, sent twice as after a lost connection. Then it is corrected.
        val category = api.categories().first { it.type == MovementType.Expense }
        val bread = TransactionInput(MovementType.Expense, 35_000, category.id, bank.id, today, "Pan")
        val expense = new()
        repeat(2) { api.save(expense, bread) }
        assertEquals(35_000, api.summary(month).expense)
        api.save(expense.copy(isNew = false), bread.copy(amount = 30_000))
        assertEquals(30_000, api.transactions(month).single().amount)

        // A transfer.
        val transfer = new()
        api.save(transfer, TransferInput(10_000, bank.id, cash.id, today, ""))
        assertEquals("Efectivo", api.transfers(month).single().toName)

        // Pockets.
        val (trip, home) = new() to new()
        api.save(trip, PocketInput("Viaje", bank.id, 200_000))
        api.save(home, PocketInput("Casa", bank.id, null))
        val deposit = PocketMove(PocketMoveType.Deposit, 20_000, "", toPocketId = trip.id)
        val moved = new().id
        repeat(2) { api.move(moved, deposit) }
        api.move(new().id, PocketMove(PocketMoveType.Transfer, 5_000, "", trip.id, home.id))
        api.move(new().id, PocketMove(PocketMoveType.Withdrawal, 1_000, "", fromPocketId = trip.id))
        assertEquals(listOf("Casa" to 5_000L, "Viaje" to 14_000L), api.pockets().map { it.name to it.balance })
        assertEquals(3, api.pocketMovements(trip.id).size)
        api.setStatus(trip.id, PocketStatus.Paused)
        assertEquals(PocketStatus.Paused, api.pockets().last().status)
        val tooMuch = assertFailsWith<ApiException> { api.move(new().id, deposit.copy(amount = 900_000)) }
        assertEquals("La cuenta solo tiene $\u00A041.000 disponibles.", tooMuch.message)
        assertFailsWith<ApiException> { api.deletePocket(trip.id) }

        api.recordScheduled()

        // Taking things back.
        api.deleteTransfer(transfer.id)
        api.deleteTransaction(expense.id)
        assertEquals(105_000, api.summary(month).balance)
        assertFailsWith<ApiException> { api.setArchived(cash.id, true) }
        api.deleteAccount(cash.id)
        assertEquals(1, api.accounts().size)
        api.signOut()
        assertFailsWith<SignedOutException> { api.accounts() }
    }

    @Test
    fun `plans, and brings and takes what is written down`() = runBlocking<Unit> {
        assumeTrue(server.startsWith("http://localhost:"), "NUVORA_TEST_SERVER is not set")
        val api = NuvoraApi(server, MemoryStore())
        api.signUp("kt${UUID.randomUUID().toString().take(8)}", "clave-de-prueba")
        val month = Month.of(LocalDate.now(), api.user().monthStart ?: 1)
        val (bank, visa) = new() to new()
        api.save(bank, AccountInput("Banco", AccountType.Bank, 1_000_000))
        api.save(visa, AccountInput("Visa", AccountType.Card, -50_000, 1_000_000, 15, 30))
        assertEquals(50_000, api.card(visa.id).status?.run { toPay + next })

        // Categories, budgets and the salary.
        val pets = new()
        api.save(pets, CategoryInput("Peces", MovementType.Expense, "pets", null))
        assertEquals("pets", api.categories().single { it.id == pets.id }.icon)
        api.saveBudget(pets.id, 100_000)
        api.save(new(), TransactionInput(MovementType.Expense, 90_000, pets.id, bank.id, today, "Pecera"))
        assertEquals(true, api.budgets(month).single().near)
        api.save(SalaryPlan(2_000_000, listOf(SalaryPart(new().id, "Casa", 60.0, PartKind.Spend, listOf(pets.id), null))))
        assertEquals(1_200_000L to 90_000L, api.salary(month).parts.single().run { assigned to used })
        api.deleteSalaryPlan()
        assertEquals(null, api.salary(month).plan)
        api.deleteBudget(pets.id)
        assertEquals(0, api.budgets(month).size)

        // What repeats, and the debts.
        val later = "${LocalDate.now().plusDays(3)}"
        val repeat = new()
        api.save(repeat, RecurringInput(MovementType.Expense, 1_000, pets.id, bank.id, later, "Comida", Frequency.Monthly, true))
        assertEquals(later to later, api.recurring().single().run { date to startDate })
        api.deleteRecurring(repeat.id)
        val debt = new()
        api.save(debt, DebtInput(DebtKind.Owe, "Laura", 20_000, bank.id, today, later, ""))
        val payment = new()
        api.save(debt.id, payment, PaymentInput(5_000, bank.id, today))
        assertEquals(15_000, api.debts().single().left)
        api.deletePayment(debt.id, payment.id)
        api.deleteDebt(debt.id)
        assertEquals(0, api.debts().size)

        // Looking back.
        assertEquals(1, api.search(SearchQuery("pecera", "expense", min = 1)).count)
        assertEquals(90_000, api.history(month).months.last().expense)
        assertEquals(Streak(1, true), api.streak(today))
        api.markQuiet(today)

        // A file, twice: the second time there is nothing new.
        val rows = List(120) { ImportedRow(MovementType.Expense, 10L + it, today, "Fila $it", bank.id, pets.id) }
        val added = mutableListOf<String>()
        api.importRows(rows) { added += it }
        api.importRows(rows) { assertEquals(0, it.size) }
        assertEquals(120, added.size)
        api.export().run {
            assertEquals(121, count)
            assertEquals(true, "Pecera" in csv)
        }
        api.undoImport(added)
        assertEquals(1, api.transactions(month).size)
        assertEquals(0, api.recordScheduled())
    }

    @Test
    fun `looks after the account of a person`() = runBlocking<Unit> {
        assumeTrue(server.startsWith("http://localhost:"), "NUVORA_TEST_SERVER is not set")
        val name = "kt${UUID.randomUUID().toString().take(8)}"
        val api = NuvoraApi(server, MemoryStore())
        api.signUp(name, "clave-de-prueba")
        assertFailsWith<ApiException> { NuvoraApi(server, MemoryStore()).signUp(name, "clave-de-prueba") }
        api.updateProfile("Ana María", name, "symbol:fox")
        api.saveMonthStart(15)
        api.user().run { assertEquals(listOf("Ana María", name, "symbol:fox", 15), listOf(this.name, username, image, monthStart)) }

        val other = NuvoraApi(server, MemoryStore())
        other.signIn(name, "clave-de-prueba")
        assertEquals(2, api.devices().size)
        api.closeDevice(api.devices().single { !it.current }.id)
        assertEquals(1, api.devices().size)

        assertFailsWith<ApiException> { api.changePassword("otra-clave", "clave-nueva-1") }
        api.changePassword("clave-de-prueba", "clave-nueva-1")
        assertFailsWith<ApiException> { api.createRecoveryCode("clave-de-prueba") }
        val code = api.createRecoveryCode("clave-nueva-1")
        val lost = NuvoraApi(server, MemoryStore())
        assertFailsWith<ApiException> { lost.recover(name, "AAAA-AAAA-AAAA-AAAA", "clave-nueva-2") }
        val next = lost.recover(name, code, "clave-nueva-2")
        assertEquals(false, next == code)
        val back = NuvoraApi(server, MemoryStore())
        back.signIn(name, "clave-nueva-2")
        assertFailsWith<ApiException> { back.deleteUser("clave-de-prueba") }
        back.deleteUser("clave-nueva-2")
        assertFailsWith<ApiException> { NuvoraApi(server, MemoryStore()).signIn(name, "clave-nueva-2") }
    }

    private fun signUp(name: String) {
        val connection = URI("$server/api/auth/sign-up/email").toURL().openConnection() as HttpURLConnection
        connection.requestMethod = "POST"
        connection.doOutput = true
        connection.setRequestProperty("Content-Type", "application/json")
        connection.setRequestProperty("expo-origin", "nuvora://")
        val body = """{"name":"$name","username":"$name","password":"clave-de-prueba"}"""
        connection.outputStream.use { it.write(body.toByteArray()) }
        assertEquals(200, connection.responseCode)
    }
}
