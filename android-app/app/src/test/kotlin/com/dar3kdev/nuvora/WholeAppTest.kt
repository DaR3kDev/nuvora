package com.dar3kdev.nuvora

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ComposeTimeoutException
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.test.core.app.ActivityScenario
import com.dar3kdev.nuvora.core.NuvoraApi
import com.dar3kdev.nuvora.core.SessionStore
import java.net.HttpURLConnection
import java.net.URI
import java.util.UUID
import org.junit.Assert.assertEquals
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

private val server = System.getenv("NUVORA_TEST_SERVER").orEmpty()

/** With the server of this computer, and the session only in memory. */
class LocalApp : NuvoraApp() {
    override val api by lazy {
        NuvoraApi(server, object : SessionStore {
            override fun read() = emptyList<String>()
            override fun write(cookies: List<String>) = Unit
        })
    }
}

/** From signing in to signing out, touching the screen and with the real server. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = LocalApp::class)
class WholeAppTest {
    @get:Rule val screen = createEmptyComposeRule()

    private fun see(text: String, times: Int = 1) = try {
        screen.waitUntil(20_000) { screen.onAllNodesWithText(text).fetchSemanticsNodes().size >= times }
    } catch (_: ComposeTimeoutException) {
        val texts = screen.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsProperties.Text)).fetchSemanticsNodes()
        throw AssertionError("«$text» is not in ${texts.map { it.config[SemanticsProperties.Text] }}")
    }

    private fun touch(text: String) {
        see(text)
        screen.onNodeWithText(text).performClick()
    }

    private fun add(amount: String, category: String) {
        screen.onNodeWithContentDescription("Registrar movimiento").performClick()
        see("Valor")
        // Empty also the second time: another form, with another id.
        screen.onNodeWithText("Valor").performTextInput(amount)
        screen.onNodeWithText(category).performScrollTo().performClick()
        touch("Guardar")
        see("Libre para gastar")
    }

    @Test
    fun `keeps the money of a person`() {
        assumeTrue("NUVORA_TEST_SERVER is not set", server.startsWith("http://localhost:"))
        val name = "kt${UUID.randomUUID().toString().take(8)}"
        signUp(name)
        ActivityScenario.launch(MainActivity::class.java).use {
            see("Usuario")
            screen.onNodeWithText("Usuario").performTextInput(name)
            screen.onNodeWithText("Contraseña").performTextInput("clave-de-prueba")
            touch("Entrar")

            touch("Crear cuenta")
            see("Nombre")
            screen.onNodeWithText("Nombre").performTextInput("Banco")
            screen.onNodeWithText("¿Cuánto tienes?").performTextInput("100000")
            touch("Guardar")
            see("$\u00A0100.000")

            add("20000", "Mercado")
            see("$\u00A080.000")
            add("20000", "Mercado")
            see("$\u00A060.000")

            touch("Cajitas")
            touch("Crear cajita")
            see("Nombre")
            screen.onNodeWithText("Nombre").performTextInput("Viaje")
            touch("Guardar")
            // The list, and not the form where it was just written.
            see("Apartado en cajitas")
            touch("Viaje")
            touch("Aportar")
            see("Valor")
            screen.onNodeWithText("Valor").performTextInput("15000")
            touch("Aportar")
            // As what it has and in its history.
            see("$\u00A015.000", times = 2)
            screen.onNodeWithContentDescription("Volver").performClick()
            touch("Inicio")
            see("$\u00A045.000")

            screen.onNodeWithContentDescription("Cerrar sesión").performClick()
            touch("Cerrar sesión")
            see("Usuario")
        }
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
