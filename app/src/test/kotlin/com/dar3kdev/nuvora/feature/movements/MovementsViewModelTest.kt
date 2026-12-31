package com.dar3kdev.nuvora.feature.movements

import android.os.Looper
import androidx.lifecycle.ViewModelStore
import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FakeServerApp
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.data.Waiting
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.domain.TransferInput
import com.dar3kdev.nuvora.navigation.Kind
import kotlinx.coroutines.CompletableDeferred
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** What it has in common with the others, saving, is in `DebtsViewModelTest`. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = FakeServerApp::class)
class MovementsViewModelTest {
    private val app = RuntimeEnvironment.getApplication() as FakeServerApp
    private val store = ViewModelStore()
    private val told = mutableListOf<String>()
    private val items = mutableListOf<Waiting>()
    private var done = 0

    /** Whether the movement stays on the phone. */
    private var kept = CompletableDeferred(false)
    private val model = MovementsViewModel(AppLink(app.api, app.answers, { told += it }, { false }, {})) {
        items += it
        kept.await()
    }.also { store.put("movements", it) }

    @After
    fun stop() {
        store.clear()
        app.server.close()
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

    private fun afterEach(vararg actions: (onDone: () -> Unit) -> Unit) = actions.forEachIndexed { index, action ->
        action { done++ }
        until("$index") { done == index + 1 && !model.state.value.saving }
    }

    private fun input(type: MovementType, note: String = "") = TransactionInput(type, 500, "c1", "a1", "2026-12-30", note)
    private val transfer = TransferInput(500, "a1", "a2", "2026-12-30", "")

    @Test
    fun `tells what was saved, and names it in case it has to wait`() {
        val new = Record("n", isNew = true)
        afterEach(
            { model.save(new, input(MovementType.Expense), "Mercado", it) },
            { model.save(new, input(MovementType.Income, "Prima"), "Salario", it) },
            { model.save(new, transfer, "Ahorros", it) },
        )
        assertEquals(
            listOf(
                "Gasto guardado: $\u00A0500 en Mercado", "Ingreso guardado: $\u00A0500 en Salario",
                "Transferencia guardada: $\u00A0500 a Ahorros",
            ),
            told,
        )
        assertEquals(listOf("Mercado", "Prima", "Transferencia"), items.map(Waiting::title))
    }

    @Test
    fun `corrects and deletes on the server, never on the phone`() {
        val old = Record("t1", isNew = false)
        afterEach(
            { model.save(old, input(MovementType.Expense), "Mercado", it) },
            { model.save(old, transfer, "Ahorros", it) },
            { model.delete("t1", Kind.Expense, it) },
            { model.delete("t1", Kind.Income, it) },
            { model.delete("t1", Kind.Transfer, it) },
        )
        assertEquals(emptyList<Waiting>(), items)
        assertEquals(listOf("Gasto eliminado", "Ingreso eliminado", "Transferencia eliminada"), told.takeLast(3))
        assertEquals(
            listOf(
                "PUT /api/transactions/t1", "PUT /api/transfers/t1", "DELETE /api/transactions/t1", "DELETE /api/transactions/t1",
                "DELETE /api/transfers/t1",
            ),
            app.server.asked.toList(),
        )
    }

    @Test
    fun `leaving before knowing that there is no connection does not lose it`() {
        kept = CompletableDeferred()
        model.save(Record("n", isNew = true), input(MovementType.Expense), "Mercado") { done++ }
        until("on its way") { items.isNotEmpty() }
        store.clear()
        kept.complete(true)
        until("told") { told.isNotEmpty() }
        assertEquals(listOf("Guardado en este teléfono, por enviar"), told)
        assertEquals(0, done)
    }
}
