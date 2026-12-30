package com.dar3kdev.nuvora.core

import java.net.HttpURLConnection
import java.net.URI
import java.time.LocalDate
import java.util.UUID
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlinx.coroutines.runBlocking
import org.junit.jupiter.api.Assumptions.assumeTrue

/** Against the server of this project, running on this computer with a database to try things. */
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

    private fun signUp(name: String) {
        val connection = URI("$server/api/auth/sign-up/email").toURL().openConnection() as HttpURLConnection
        connection.requestMethod = "POST"
        connection.doOutput = true
        connection.setRequestProperty("Content-Type", "application/json")
        connection.setRequestProperty("expo-origin", "nuvora://")
        val body = """{"name":"$name","username":"$name","password":"clave-de-prueba","email":"$name@nuvora.invalid"}"""
        connection.outputStream.use { it.write(body.toByteArray()) }
        assertEquals(200, connection.responseCode)
    }
}
