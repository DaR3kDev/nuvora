package com.dar3kdev.nuvora.core

import java.io.File
import java.io.IOException
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.yield
import org.junit.jupiter.api.io.TempDir

class OutboxTest {
    @TempDir lateinit var folder: File
    private val answers = mutableMapOf<String, ApiException>()
    private val sent = mutableListOf<String>()

    /** As in another opening of the app. */
    private fun outbox(user: String) = Outbox(PhoneFiles(folder)) {
        yield()
        answers[it.id]?.let { reason -> throw reason }
        sent += it.id
    }.apply { open(user) }

    private fun item(id: String) =
        Waiting(id, "Mercado", TransactionInput(MovementType.Expense, 1_000, "c", "a", "2026-01-01", ""))

    private fun Outbox.ids() = items.value.map(Waiting::id)

    @Test
    fun `keeps what is waiting when the app closes, and sends it once and in order`() = runBlocking {
        val first = outbox("ana")
        for (id in listOf("a", "b")) first.add(item(id))
        answers["a"] = OfflineException()
        assertEquals(0, first.sendAll())
        assertEquals(emptyList(), sent)
        answers.clear()
        val second = outbox("ana")
        assertEquals(listOf(item("a"), item("b")), second.items.value)
        assertEquals(2, List(2) { async { second.sendAll() } }.awaitAll().sum())
        assertEquals(listOf("a", "b"), sent)
        assertEquals(emptyList(), outbox("ana").ids())
    }

    @Test
    fun `sets apart what the server rejects, and retries what failed by itself`() = runBlocking {
        val outbox = outbox("ana")
        for (id in listOf("bad", "busy", "good")) outbox.add(item(id))
        answers["bad"] = ApiException("No se puede.", 409)
        answers["busy"] = ApiException("Espera.", 503)
        outbox.sendAll()
        assertEquals(listOf("good"), sent)
        assertEquals(listOf("bad" to "No se puede.", "busy" to null), outbox.items.value.map { it.id to it.problem })
        answers.clear()
        outbox.sendAll()
        assertEquals(listOf("good", "busy"), sent)
        outbox.discard("bad")
        assertEquals(emptyList(), outbox("ana").ids())
    }

    @Test
    fun `never sends or shows what belongs to another person`() = runBlocking {
        val outbox = outbox("ana")
        for (id in listOf("a", "b")) outbox.add(item(id))
        val sending = async { outbox.sendAll() }
        yield()
        outbox.open("luis")
        assertEquals(emptyList(), outbox.ids())
        sending.await()
        assertEquals(listOf("a"), sent)
        assertEquals(listOf("b"), outbox("ana").ids())
        assertEquals(emptyList(), outbox("luis").ids())
    }

    @Test
    fun `says when it could not be kept`() {
        val file = File(folder, "taken").apply { writeText("") }
        val outbox = Outbox(PhoneFiles(file)) {}.apply { open("ana") }
        assertFailsWith<IOException> { outbox.add(item("a")) }
        assertEquals(emptyList(), outbox.ids())
    }
}
