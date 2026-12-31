package com.dar3kdev.nuvora.feature.debts

import android.os.Looper
import androidx.lifecycle.ViewModelStore
import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FakeServerApp
import com.dar3kdev.nuvora.data.ApiException
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.data.SignedOutException
import com.dar3kdev.nuvora.domain.DebtInput
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.PaymentInput
import java.util.concurrent.CountDownLatch
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

private const val READ = "GET /api/debts"
private const val PAY = "POST /api/debts/d1/payments"

/** Laura is owed 500, of which 200 are paid. */
private const val LAURA =
    """[{"id":"d1","kind":"owe","person":"Laura","amount":500,"date":"2026-12-01","paid":200,
    "payments":[{"id":"p1","amount":200,"date":"2026-12-15"}]}]"""

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = FakeServerApp::class)
class DebtsViewModelTest {
    private val app = RuntimeEnvironment.getApplication() as FakeServerApp
    private val server = app.server
    private var store = ViewModelStore()

    /** What the rest of the app is told. */
    private val told = mutableListOf<String>()
    private val refused = mutableListOf<ApiException>()
    private val late = mutableListOf<String>()
    private var done = 0
    private val link =
        AppLink(app.api, app.answers, { told += it }, { refused += it; it is SignedOutException }, { late += it })

    init {
        server.answers[READ] = 200 to LAURA
    }

    @After
    fun stop() {
        store.clear()
        server.close()
    }

    private fun open(forForm: Boolean = false): DebtsViewModel {
        store.clear()
        store = ViewModelStore()
        return DebtsViewModel(link, forForm)
            .also { store.put("debts", it) }
    }

    private fun until(what: String, happened: () -> Boolean) {
        val limit = System.nanoTime() + 10_000_000_000
        while (true) {
            shadowOf(Looper.getMainLooper()).idle()
            if (happened()) return
            if (System.nanoTime() > limit) throw AssertionError("Never happened: $what")
            Thread.sleep(2)
        }
    }

    private fun loaded(forForm: Boolean = false) = open(forForm).also { model -> until("loaded") { model.state.value.value != null } }

    private fun DebtsViewModel.pay(amount: Long, id: String = "p2", isNew: Boolean = true) =
        save(state.value.value!!.single(), Record(id, isNew), PaymentInput(amount, null, "2026-12-30")) { done++ }

    @Test
    fun `reads the debts, and another screen has them at once`() {
        assertEquals("Laura", loaded().state.value.value?.single()?.person)
        assertEquals("Laura", open().state.value.value?.single()?.person)
        until("quiet") { true }
        assertEquals(1, server.timesAsked(READ))
    }

    @Test
    fun `says why there are none, and tries again`() {
        server.answers[READ] = 500 to """{"error":"Algo falló."}"""
        val model = open()
        until("failed") { model.state.value.loadError != null }
        assertNull(model.state.value.value)
        server.answers[READ] = 200 to LAURA
        model.retry()
        until("loaded") { model.state.value.value != null }
        assertNull(model.state.value.loadError)
    }

    @Test
    fun `what fails after leaving is said by the app`() {
        val model = loaded()
        val answer = CountDownLatch(1)
        server.held[PAY] = answer
        server.answers[PAY] = 409 to """{"error":"Ya está pagada."}"""
        model.pay(300)
        until("asked") { server.timesAsked(PAY) == 1 }
        store.clear()
        answer.countDown()
        until("said") { late.isNotEmpty() }
        assertEquals(listOf("Ya está pagada."), late)
        assertEquals(0, done)
    }

    @Test
    fun `without a connection shows the last ones, and says so`() {
        loaded()
        server.plugged = false
        app.answers.expire()
        val model = open()
        until("old") { model.state.value.old }
        assertEquals("Laura", model.state.value.value?.single()?.person)
    }

    @Test
    fun `a form waits for the debts of now`() {
        loaded()
        app.answers.expire()
        assertEquals("Laura", open().state.value.value?.single()?.person)
        assertNull(open(forForm = true).state.value.value)
    }

    @Test
    fun `reads them again when something changes in the app`() {
        val model = loaded()
        server.answers[READ] = 200 to "[]"
        app.answers.expire()
        until("read again") { model.state.value.value?.isEmpty() == true }
    }

    @Test
    fun `saves a debt once, tells the app and goes back`() {
        val gate = CountDownLatch(1)
        server.held["POST /api/debts"] = gate
        val model = loaded(forForm = true)
        val input = DebtInput(DebtKind.Lent, "Pedro", 90_000, null, "2026-12-30", null, "")
        repeat(2) { model.save(Record("d2", isNew = true), input) { done++ } }
        assertTrue(model.state.value.saving)
        gate.countDown()
        until("saved") { !model.state.value.saving }
        assertEquals(listOf("Préstamo guardado: $\u00A090.000, Pedro"), told)
        assertEquals(1, done)
        assertEquals(1, server.timesAsked("POST /api/debts"))
    }

    @Test
    fun `says when a payment ends the debt`() {
        val model = loaded(forForm = true)
        model.pay(100)
        until("saved") { done == 1 && !model.state.value.saving }
        model.pay(300)
        until("saved") { done == 2 && !model.state.value.saving }
        // The 200 that were paid are being replaced.
        model.pay(500, id = "p1", isNew = false)
        until("saved") { done == 3 }
        assertEquals(listOf("Abono guardado", "Deuda pagada", "Deuda pagada"), told)
    }

    @Test
    fun `deletes a debt or one of its payments`() {
        val model = loaded(forForm = true)
        model.deletePayment("d1", "p1") { done++ }
        until("deleted") { done == 1 && !model.state.value.saving }
        model.delete("d1") { done++ }
        until("deleted") { done == 2 }
        assertEquals(1, server.timesAsked("DELETE /api/debts/d1/payments/p1"))
        assertEquals(1, server.timesAsked("DELETE /api/debts/d1"))
        assertEquals(listOf("Abono eliminado", "Deuda eliminada"), told)
    }

    @Test
    fun `what the server refuses leaves the form open, until it is right`() {
        server.answers[PAY] = 409 to """{"error":"La cuenta está archivada."}"""
        val model = loaded(forForm = true)
        model.pay(100)
        until("refused") { model.state.value.saveError != null && !model.state.value.saving }
        assertEquals("La cuenta está archivada.", model.state.value.saveError)
        assertEquals(0, done)
        assertTrue(told.isEmpty())
        server.answers.remove(PAY)
        model.pay(100)
        until("saved") { done == 1 }
        assertNull(model.state.value.saveError)
    }

    @Test
    fun `leaving while it saves does not stop it, nor goes back twice`() {
        val gate = CountDownLatch(1)
        server.held[PAY] = gate
        val model = loaded(forForm = true)
        model.pay(100)
        until("on its way") { server.asked.contains(PAY) }
        store.clear()
        gate.countDown()
        until("told") { told.isNotEmpty() && !model.state.value.saving }
        assertEquals(0, done)
    }

    @Test
    fun `when the session ends, the app decides`() {
        server.answers[PAY] = 401 to """{"error":"Tu sesión terminó."}"""
        val model = loaded(forForm = true)
        model.pay(100)
        until("out") { refused.isNotEmpty() && !model.state.value.saving }
        assertTrue(refused.single() is SignedOutException)
        assertNull(model.state.value.saveError)
        assertFalse(done > 0)
    }
}
