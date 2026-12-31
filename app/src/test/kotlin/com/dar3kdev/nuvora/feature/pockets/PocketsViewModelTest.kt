package com.dar3kdev.nuvora.feature.pockets

import android.os.Looper
import androidx.lifecycle.ViewModelStore
import com.dar3kdev.nuvora.AppLink
import com.dar3kdev.nuvora.FakeServerApp
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketMove
import com.dar3kdev.nuvora.domain.PocketMoveType
import com.dar3kdev.nuvora.domain.PocketStatus
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** What both have in common, reading and saving, is in `DebtsViewModelTest`. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = FakeServerApp::class)
class PocketsViewModelTest {
    private val app = RuntimeEnvironment.getApplication() as FakeServerApp
    private val store = ViewModelStore()
    private val told = mutableListOf<String>()
    private val link = AppLink(app.api, app.answers, { told += it }, { false }, {})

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

    @Test
    fun `tells each way of moving money, and a form asks for no history`() {
        val model = PocketsViewModel(link, historyOf = null).also { store.put("pockets", it) }
        val trip = Pocket("p1", "Viaje", 900, PocketStatus.Active, "a1", "Efectivo")
        var done = 0
        for (type in PocketMoveType.entries) {
            val before = done
            model.move("m-$type", trip, PocketMove(type, 500, "")) { done++ }
            until("$type") { done > before && !model.state.value.saving }
        }
        assertEquals(
            listOf(
                "Aporte guardado: $\u00A0500 en Viaje", "Retiro guardado: $\u00A0500 de Viaje", "Traslado guardado: $\u00A0500 de Viaje",
            ),
            told,
        )
        assertEquals(0, app.server.asked.count { it.startsWith("GET /api/pockets/") })
    }
}
