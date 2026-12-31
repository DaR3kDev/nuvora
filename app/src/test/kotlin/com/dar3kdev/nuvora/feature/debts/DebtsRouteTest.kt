package com.dar3kdev.nuvora.feature.debts

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ComposeTimeoutException
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.test.core.app.ActivityScenario
import com.dar3kdev.nuvora.FakeServerApp
import com.dar3kdev.nuvora.MainActivity
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.opening
import java.util.concurrent.CountDownLatch
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

private const val PAY = "POST /api/debts/d1/payments"

private fun laura(paid: Int) =
    """[{"id":"d1","kind":"owe","person":"Laura","amount":500000,"date":"2026-12-01","paid":$paid,"payments":[]}]"""

/** The debts inside the whole app, with a server that answers what the test says. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = FakeServerApp::class)
class DebtsRouteTest {
    @get:Rule val screen = createEmptyComposeRule()
    private val app = RuntimeEnvironment.getApplication() as FakeServerApp
    private val server = app.server

    @After
    fun stop() = server.close()

    private fun see(text: String) = try {
        screen.waitUntil(10_000) { screen.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
    } catch (_: ComposeTimeoutException) {
        val texts = screen.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsProperties.Text)).fetchSemanticsNodes()
        throw AssertionError("«$text» is not in ${texts.map { it.config[SemanticsProperties.Text] }}")
    }

    private fun touch(text: String) {
        see(text)
        screen.onNodeWithText(text).performClick()
    }

    private fun inDebts(test: (ActivityScenario<MainActivity>) -> Unit) {
        server.answers["GET /api/debts"] = 200 to laura(paid = 0)
        runBlocking { app.api.signIn("ana", "clave-de-prueba") }
        ActivityScenario.launch<MainActivity>(app.opening(Place(screen = Screen.Debts))).use(test)
    }

    private fun startPaying() {
        touch("Laura")
        touch("Registrar abono")
        see("Valor del abono")
        screen.onNodeWithText("Valor del abono").performTextInput("200000")
    }

    @Test
    fun `a payment changes the debt and the balances`() = inDebts {
        startPaying()
        val before = server.timesAsked("GET /api/summary")
        server.answers["GET /api/debts"] = 200 to laura(paid = 200_000)
        touch("Guardar")
        // Back in the debt, with what is left of it.
        see("$\u00A0300.000")
        screen.onNodeWithText("Registrar abono").assertExists()
        see("Abono guardado")
        assertTrue(server.timesAsked("GET /api/summary") > before)
    }

    @Test
    fun `turning the phone does not forget that it is saving`() = inDebts { activity ->
        val gate = CountDownLatch(1)
        server.held[PAY] = gate
        startPaying()
        touch("Guardar")
        see("Guardando…")
        activity.recreate()
        see("Guardando…")
        gate.countDown()
        see("Abono guardado")
        assertEquals(1, server.timesAsked(PAY))
    }

    @Test
    fun `what went wrong in one form is not of the next one`() = inDebts {
        server.answers[PAY] = 409 to """{"error":"La cuenta está archivada."}"""
        startPaying()
        touch("Guardar")
        see("La cuenta está archivada.")
        screen.onNodeWithContentDescription("Volver").performClick()
        touch("Registrar abono")
        see("Valor del abono")
        screen.onNodeWithText("La cuenta está archivada.").assertDoesNotExist()
    }
}
