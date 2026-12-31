package com.dar3kdev.nuvora.feature.pockets

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ComposeTimeoutException
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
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
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

private const val MOVE = "POST /api/pocket-movements"
private const val STATUS = "PUT /api/pockets/p1/status"
private const val HISTORY = "GET /api/pockets/p1/movements"

private fun pocket(id: String, name: String, balance: Int) =
    """{"id":"$id","name":"$name","accountId":"a1","accountName":"Efectivo","balance":$balance,"status":"active"}"""

private val moved =
    """[{"id":"m1","type":"deposit","origin":"manual","amount":20000,"toPocketId":"p1","note":"","date":"2026-12-01"}]"""

/** The pockets inside the whole app, with a server that answers what the test says. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = FakeServerApp::class)
class PocketsRouteTest {
    @get:Rule val screen = createEmptyComposeRule()
    private val app = RuntimeEnvironment.getApplication() as FakeServerApp
    private val server = app.server

    @Before
    fun signIn() {
        server.answers["GET /api/accounts"] =
            200 to """[{"id":"a1","name":"Efectivo","type":"cash","balance":90000,"reserved":20000,"initialBalance":0,"archived":false}]"""
        server.answers["GET /api/pockets"] = 200 to "[${pocket("p1", "Viaje", 20_000)}]"
        runBlocking { app.api.signIn("ana", "clave-de-prueba") }
    }

    @After
    fun stop() = server.close()

    private fun open(place: Screen, test: (ActivityScenario<MainActivity>) -> Unit) =
        ActivityScenario.launch<MainActivity>(app.opening(Place(screen = place))).use(test)

    private fun until(what: String, done: () -> Boolean) = try {
        screen.waitUntil(10_000, done)
    } catch (_: ComposeTimeoutException) {
        val texts = screen.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsProperties.Text)).fetchSemanticsNodes()
        throw AssertionError("«$what» is not in ${texts.map { it.config[SemanticsProperties.Text] }}")
    }

    private fun isSeen(text: String) = screen.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty()
    private fun see(text: String) = until(text) { isSeen(text) }
    private fun gone(text: String) = until("gone: $text") { !isSeen(text) }

    private fun touch(text: String) {
        see(text)
        screen.onAllNodesWithText(text).onLast().performClick()
        screen.waitForIdle()
    }

    private fun reach(text: String) {
        see(text)
        screen.onNodeWithText(text).performScrollTo().performClick()
        screen.waitForIdle()
    }

    private fun sent(route: String) = server.bodies.single { it.startsWith("$route ") }

    private fun startMoving(amount: String) {
        touch("Aportar")
        see("Aportar · Viaje")
        screen.onNodeWithText("Valor").performTextInput(amount)
    }

    @Test
    fun `money put in a pocket changes it, its history and the balances`() = open(Screen.Pocket("p1")) {
        see("Aquí verás cada aporte, retiro y traslado.")
        startMoving("30000")
        val before = server.timesAsked("GET /api/summary")
        server.answers["GET /api/pockets"] = 200 to "[${pocket("p1", "Viaje", 50_000)}]"
        server.answers[HISTORY] = 200 to moved
        touch("Aportar")
        see("Aporte guardado: $\u00A030.000 en Viaje")
        gone("Aportar · Viaje")
        see("$\u00A050.000")
        gone("Aquí verás cada aporte, retiro y traslado.")
        assertTrue(""""toPocketId":"p1"""" in sent(MOVE))
        assertTrue(server.timesAsked("GET /api/summary") > before)
    }

    @Test
    fun `turning the phone does not move the money twice`() = open(Screen.Pocket("p1")) { activity ->
        val gate = CountDownLatch(1)
        server.held[MOVE] = gate
        startMoving("30000")
        touch("Aportar")
        see("Guardando…")
        activity.recreate()
        see("Guardando…")
        gate.countDown()
        see("Aporte guardado: $\u00A030.000 en Viaje")
        assertEquals(1, server.timesAsked(MOVE))
    }

    @Test
    fun `what went wrong in one form is not of the next one`() = open(Screen.Pocket("p1")) {
        server.answers[MOVE] = 409 to """{"error":"La cuenta no tiene ese dinero."}"""
        startMoving("30000")
        touch("Aportar")
        see("La cuenta no tiene ese dinero.")
        screen.onNodeWithContentDescription("Volver").performClick()
        gone("Aportar · Viaje")
        touch("Aportar")
        see("Aportar · Viaje")
        assertTrue(!isSeen("La cuenta no tiene ese dinero."))
    }

    @Test
    fun `what fails after leaving is said as a notice`() = open(Screen.Pocket("p1")) {
        val gate = CountDownLatch(1)
        server.held[MOVE] = gate
        server.answers[MOVE] = 409 to """{"error":"La cuenta no tiene ese dinero."}"""
        startMoving("30000")
        touch("Aportar")
        see("Guardando…")
        screen.onNodeWithContentDescription("Volver").performClick()
        gone("Aportar · Viaje")
        gate.countDown()
        see("Lo último no se completó. La cuenta no tiene ese dinero.")
        see("Historial")
    }

    @Test
    fun `a new pocket opens to put money in it, with its history`() = open(Screen.PocketEditor()) {
        see("Nueva cajita")
        screen.onNodeWithText("Nombre").performTextInput("Regalos")
        // The server only knows it once it is saved, with the id that the phone chose.
        val gate = CountDownLatch(1)
        server.held["POST /api/pockets"] = gate
        touch("Guardar")
        until("sent") { server.bodies.any { it.startsWith("POST /api/pockets ") } }
        val id = Regex(""""id":"([^"]+)"""").find(sent("POST /api/pockets"))!!.groupValues[1]
        server.answers["GET /api/pockets"] = 200 to "[${pocket(id, "Regalos", 0)}]"
        gate.countDown()
        see("Cajita creada. Ya puedes hacer tu primer aporte")
        see("Aportar")
        see("Aquí verás cada aporte, retiro y traslado.")
        assertTrue(!isSeen("Nueva cajita"))
        assertTrue(server.timesAsked("GET /api/pockets/$id/movements") > 0)
    }

    @Test
    fun `editing one goes back to it`() = open(Screen.Pocket("p1")) {
        see("Aportar")
        screen.onNodeWithContentDescription("Editar cajita").performClick()
        see("Editar cajita")
        server.answers["GET /api/pockets"] = 200 to "[${pocket("p1", "Viaje largo", 20_000)}]"
        touch("Guardar")
        see("Cajita actualizada")
        see("Viaje largo")
        see("Historial")
        assertEquals(1, server.timesAsked("PUT /api/pockets/p1"))
    }

    @Test
    fun `pauses one, or says why not`() = open(Screen.Pocket("p1")) {
        server.answers[STATUS] = 409 to """{"error":"Ahora no se puede."}"""
        reach("Estado")
        reach("Pausar")
        see("Ahora no se puede.")
        server.answers -= STATUS
        reach("Pausar")
        see("Cajita en pausa")
        gone("Ahora no se puede.")
        assertTrue(server.bodies.last { it.startsWith(STATUS) }.endsWith("""{"status":"paused"}"""))
    }

    @Test
    fun `deletes an empty one only after asking, and leaves it`() = open(Screen.Pocket("p1")) {
        val route = "DELETE /api/pockets/p1"
        see("Aquí verás cada aporte, retiro y traslado.")
        reach("Estado")
        reach("Eliminar")
        see("¿Eliminar «Viaje»?")
        assertEquals(0, server.timesAsked(route))
        server.answers["GET /api/pockets"] = 200 to "[]"
        touch("Eliminar")
        see("Cajita eliminada")
        see("Libre para gastar")
        assertEquals(1, server.timesAsked(route))
    }

    @Test
    fun `one that moved money cannot be deleted`() {
        server.answers[HISTORY] = 200 to moved
        open(Screen.Pocket("p1")) {
            reach("Estado")
            see("Archivar")
            assertTrue(!isSeen("Eliminar"))
        }
    }
}
