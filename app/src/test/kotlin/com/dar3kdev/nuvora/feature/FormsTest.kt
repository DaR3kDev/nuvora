package com.dar3kdev.nuvora.feature

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ComposeTimeoutException
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextReplacement
import androidx.test.core.app.ActivityScenario
import com.dar3kdev.nuvora.FakeProvider
import com.dar3kdev.nuvora.FakeServerApp
import com.dar3kdev.nuvora.MainActivity
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.opening
import com.dar3kdev.nuvora.phoneKeys
import java.security.Security
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

private const val PIN = "481526"

/** The forms inside the whole app: what they do not accept, and what reaches the server. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = FakeServerApp::class)
class FormsTest {
    @get:Rule val screen = createEmptyComposeRule()
    private val app = RuntimeEnvironment.getApplication() as FakeServerApp
    private val server = app.server

    @Before
    fun signIn() {
        phoneKeys.clear()
        Security.addProvider(FakeProvider())
        server.answers["GET /api/accounts"] =
            200 to """[{"id":"a1","name":"Efectivo","type":"cash","balance":50000,"reserved":0,"initialBalance":50000,"archived":false}]"""
        server.answers["GET /api/categories"] = 200 to """[{"id":"c1","name":"Mercado","type":"expense","icon":"cart"}]"""
        runBlocking { app.api.signIn("ana", "clave-de-prueba") }
    }

    @After
    fun stop() {
        server.close()
        Security.removeProvider("AndroidKeyStore")
    }

    private fun open(place: Screen, test: () -> Unit) =
        ActivityScenario.launch<MainActivity>(app.opening(Place(screen = place))).use { test() }

    private fun isSeen(text: String) = screen.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty()

    private fun until(what: String, done: () -> Boolean) = try {
        screen.waitUntil(10_000, done)
    } catch (_: ComposeTimeoutException) {
        val texts = screen.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsProperties.Text)).fetchSemanticsNodes()
        throw AssertionError("«$what» is not in ${texts.map { it.config[SemanticsProperties.Text] }}")
    }

    private fun see(text: String) = until(text) { isSeen(text) }

    private fun touch(text: String) {
        see(text)
        screen.onNodeWithText(text).performClick()
        screen.waitForIdle()
    }

    /** What may be further down. */
    private fun reach(text: String) {
        see(text)
        screen.onNodeWithText(text).performScrollTo().performClick()
        screen.waitForIdle()
    }

    private fun write(label: String, text: String) {
        see(label)
        screen.onNodeWithText(label).performTextReplacement(text)
    }

    /** The fields of the only time it was sent. */
    private fun sent(route: String): Map<String, String> {
        until(route) { server.timesAsked(route) == 1 }
        val body = server.bodies.single { it.startsWith("$route ") }.removePrefix("$route ")
        return Json.parseToJsonElement(body).jsonObject.mapValues { "${(it.value as? JsonPrimitive)?.content}" }
    }

    @Test
    fun `changes the password only for a good one`() = open(Screen.Password) {
        val route = "POST /api/auth/change-password"
        touch("Cambiar contraseña")
        see("Escribe tu contraseña actual.")
        write("Contraseña actual", "la-de-antes")
        write("Contraseña nueva", "la-de-antes")
        see("Elige una distinta de la actual.")
        write("Contraseña nueva", "corta")
        see("La contraseña necesita mínimo 8 caracteres.")
        touch("Cambiar contraseña")
        assertEquals(0, server.timesAsked(route))

        write("Contraseña nueva", "otra-mas-larga")
        touch("Cambiar contraseña")
        val fields = sent(route)
        assertEquals("la-de-antes" to "otra-mas-larga", fields["currentPassword"] to fields["newPassword"])
        assertEquals("true", fields["revokeOtherSessions"])
        see("Libre para gastar")
    }

    @Test
    fun `a wrong password is told in its form`() = open(Screen.Password) {
        server.answers["POST /api/auth/change-password"] = 400 to """{"code":"INVALID_PASSWORD"}"""
        write("Contraseña actual", "no-es-esta")
        write("Contraseña nueva", "otra-mas-larga")
        touch("Cambiar contraseña")
        see("La contraseña no es correcta.")
        see("Contraseña nueva")
    }

    @Test
    fun `deletes the user only after asking`() = open(Screen.DeleteAccount) {
        val route = "POST /api/auth/delete-user"
        touch("Eliminar mi cuenta")
        see("Escribe tu contraseña.")
        write("Contraseña", "clave-de-prueba")
        touch("Eliminar mi cuenta")
        see("¿Eliminar tu cuenta de Nuvora?")
        touch("Cancelar")
        assertEquals(0, server.timesAsked(route))

        touch("Eliminar mi cuenta")
        touch("Eliminar")
        assertEquals("clave-de-prueba", sent(route)["password"])
        see("Empezar")
        assertFalse(app.api.hasSession)
    }

    @Test
    fun `gives another recovery code`() = open(Screen.RecoveryCode) {
        val route = "POST /api/auth/recovery-code"
        touch("Crear código")
        see("Escribe tu contraseña.")
        assertEquals(0, server.timesAsked(route))
        write("Contraseña", "clave-de-prueba")
        touch("Crear código")
        assertEquals("clave-de-prueba", sent(route)["password"])
        see("UNO-DOS")
        reach("Ya lo guardé")
        until("gone") { !isSeen("UNO-DOS") }
    }

    @Test
    fun `chooses the day on which the month starts`() = open(Screen.MonthStart) {
        see("Este mes sería")
        screen.onNodeWithContentDescription("Día 31").performScrollTo().performClick()
        see("En los meses más cortos empieza el último día.")
        screen.onNodeWithContentDescription("Día 25").performScrollTo().performClick()
        touch("Guardar")
        assertEquals(mapOf("monthStart" to "25"), sent("POST /api/auth/update-user"))
        see("Tu mes quedó actualizado")
    }

    @Test
    fun `turns the lock on and off with its PIN`() = open(Screen.Security) {
        write("PIN", PIN)
        write("Repite el PIN", "481527")
        reach("Activar bloqueo")
        see("Los dos PIN no coinciden.")
        assertNull(app.lock.state.value.settings)
        write("Repite el PIN", PIN)
        reach("Activar bloqueo")
        see("Quitar bloqueo")
        assertNotNull(app.lock.state.value.settings)

        reach("Quitar bloqueo")
        write("PIN actual", "111222")
        reach("Quitar bloqueo")
        see("Ese no es tu PIN actual.")
        assertNotNull(app.lock.state.value.settings)
        write("PIN actual", PIN)
        reach("Quitar bloqueo")
        see("Activar bloqueo")
        assertNull(app.lock.state.value.settings)
    }

    @Test
    fun `creates a pocket that fills by itself`() = open(Screen.PocketEditor()) {
        val route = "POST /api/pockets"
        touch("Guardar")
        see("Escribe un nombre para la cajita.")
        write("Nombre", " Viaje ")
        write("Meta (opcional)", "2000000")
        reach("Más opciones")
        write("Aporte fijo cada mes", "200000")
        write("Día del aporte", "31")
        see("Escribe un día entre 1 y 28.")
        write("Día del aporte", "5")
        write("Porcentaje de cada ingreso", "120")
        see("Escribe un porcentaje entre 0 y 100, con máximo dos decimales.")
        touch("Guardar")
        assertEquals(0, server.timesAsked(route))

        write("Porcentaje de cada ingreso", "12,5")
        touch("Guardar")
        val fields = sent(route)
        assertEquals(
            listOf("Viaje", "a1", "2000000", "200000", "5", "12.5"),
            listOf("name", "accountId", "goalAmount", "autoAmount", "autoDay", "incomePercent").map(fields::get),
        )
    }

    @Test
    fun `without a monthly amount its day is not sent`() = open(Screen.PocketEditor()) {
        write("Nombre", "Ahorros")
        touch("Guardar")
        val fields = sent("POST /api/pockets")
        assertEquals(listOf("null", "null", "null"), listOf("goalAmount", "autoAmount", "autoDay").map(fields::get))
    }

    @Test
    fun `writes a debt down`() = open(Screen.DebtEditor()) {
        val route = "POST /api/debts"
        touch("Guardar")
        see("Escribe con quién es la deuda.")
        write("¿A quién le debes?", "Laura")
        see("Escribe un valor mayor que cero.")
        assertEquals(0, server.timesAsked(route))
        write("Valor", "500000")
        reach("Efectivo")
        touch("Guardar")
        val fields = sent(route)
        assertEquals(listOf("owe", "Laura", "500000", "a1"), listOf("kind", "person", "amount", "accountId").map(fields::get))
        see("Libre para gastar")
    }

    @Test
    fun `goes from the categories to change one`() = open(Screen.Categories) {
        see("No hay categorías de este tipo.")
        reach("Mercado")
        see("Editar categoría")
        write("Nombre", "Comida")
        touch("Guardar")
        val fields = sent("PUT /api/categories/c1")
        assertEquals("Comida" to "cart", fields["name"] to fields["icon"])
        see("Crear categoría")
        assertTrue(isSeen("Categorías"))
    }
}
