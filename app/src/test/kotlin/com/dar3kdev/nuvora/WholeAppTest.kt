package com.dar3kdev.nuvora

import android.os.Looper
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
import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import com.dar3kdev.nuvora.data.NuvoraApi
import com.dar3kdev.nuvora.data.SessionStore
import com.dar3kdev.nuvora.widgets.Topic
import com.dar3kdev.nuvora.widgets.signedOut
import com.dar3kdev.nuvora.widgets.turnedOff
import java.net.ServerSocket
import java.net.Socket
import java.net.URI
import java.time.Duration
import java.util.Collections
import java.util.UUID
import kotlin.concurrent.thread
import org.junit.Assert.assertEquals
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

private val server = System.getenv("NUVORA_TEST_SERVER").orEmpty()

/** Between the app and the server of this computer, to take the connection away. */
private object Cable {
    private val gate = ServerSocket(0)
    private val open = Collections.synchronizedSet(mutableSetOf<Socket>())
    val address = "http://localhost:${gate.localPort}"

    @Volatile var plugged = true
        set(value) {
            field = value
            if (!value) open.toList().forEach(Socket::close)
        }

    init {
        thread(isDaemon = true) {
            while (true) {
                val phone = gate.accept()
                if (plugged) join(phone, URI(server).run { Socket(host, port) }) else phone.close()
            }
        }
    }

    private fun join(phone: Socket, server: Socket) {
        for ((from, to) in listOf(phone to server, server to phone)) {
            open += from
            thread(isDaemon = true) {
                runCatching { from.getInputStream().copyTo(to.getOutputStream()) }
                phone.close()
                server.close()
                open -= from
            }
        }
    }
}

/** With the server of this computer, and the session only in memory. */
class LocalApp : NuvoraApp() {
    override val api by lazy {
        NuvoraApi(Cable.address, object : SessionStore {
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

    /** What waits a moment before doing something. The clock of this phone only moves when it is told to. */
    private fun await(done: () -> Boolean) = screen.waitUntil(20_000) {
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(1))
        done()
    }

    private fun touch(text: String) {
        see(text)
        screen.onNodeWithText(text).performClick()
    }

    private fun add(amount: String, category: String, then: String = "Libre para gastar") {
        screen.onNodeWithContentDescription("Registrar movimiento").performClick()
        see("Valor")
        // Empty also the second time: another form, with another id.
        screen.onNodeWithText("Valor").performTextInput(amount)
        screen.onNodeWithText(category).performScrollTo().performClick()
        touch("Guardar")
        see(then)
    }

    @Test
    fun `keeps the money of a person`() {
        assumeTrue("NUVORA_TEST_SERVER is not set", server.startsWith("http://localhost:"))
        val name = "kt${UUID.randomUUID().toString().take(8)}"
        ActivityScenario.launch(MainActivity::class.java).use {
            touch("Empezar")
            for (step in listOf("Anotar su mercado", "Guardar para su viaje", "Poner un tope", "Terminar el día")) touch(step)
            touch("Crear mi cuenta")
            see("Usuario")
            screen.onNodeWithText("Usuario").performTextInput(name)
            screen.onNodeWithText("Contraseña").performTextInput("clave-de-prueba")
            touch("Crear cuenta")
            see("Guarda este código")
            touch("Ya lo guardé")

            touch("Crear cuenta")
            see("Nombre")
            screen.onNodeWithText("Nombre").performTextInput("Banco")
            screen.onNodeWithText("¿Cuánto tienes?").performTextInput("100000")
            touch("Guardar")
            see("$\u00A0100.000")

            // The first steps and the offer of reminders take most of the screen.
            touch("Ocultar")
            add("20000", "Mercado")
            see("$\u00A080.000")
            touch("Ahora no")
            add("20000", "Mercado")
            see("$\u00A060.000")

            // Without a connection it is kept, and sent when there is one again.
            Cable.plugged = false
            add("7000", "Mercado", then = "Por enviar")
            see("Por enviar")
            see("$\u00A060.000")
            Cable.plugged = true
            screen.onNodeWithText("Enviar ahora").performScrollTo().performClick()
            see("$\u00A053.000")
            screen.onNodeWithText("Por enviar").assertDoesNotExist()

            // Another opening without a connection shows the last thing seen.
            Cable.plugged = false
            it.onActivity { activity -> activity.viewModelStore.clear() }
            it.recreate()
            see("Sin conexión. Lo que ves es de hoy.")
            see("$\u00A053.000")
            Cable.plugged = true
            it.moveToState(Lifecycle.State.CREATED)
            it.moveToState(Lifecycle.State.RESUMED)

            touch("Cajitas")
            touch("Crear cajita")
            see("Nombre")
            screen.onNodeWithText("Nombre").performTextInput("Viaje")
            touch("Guardar")
            // It opens the new one, ready for its first money.
            see("Apartado en Banco")
            touch("Aportar")
            see("Valor")
            screen.onNodeWithText("Valor").performTextInput("15000")
            touch("Aportar")
            // As what it has and in its history.
            see("$\u00A015.000", times = 2)
            screen.onNodeWithContentDescription("Volver").performClick()
            touch("Inicio")
            see("$\u00A038.000")

            // What is seen out of the app: a widget and the notices.
            screen.onNodeWithContentDescription("Perfil").performClick()
            touch("Widgets")
            touch("Libre para gastar")
            screen.onNodeWithContentDescription("Volver").performClick()
            touch("Recordatorios")
            touch("Resumen del mes")
            screen.onNodeWithContentDescription("Volver").performClick()
            val app = RuntimeEnvironment.getApplication() as NuvoraApp
            val free = { app.board.now.value.contents[Topic.Balance] }
            await { free()?.amount == "$\u00A038.000" && app.notifier.waiting().isNotEmpty() }
            assertEquals(turnedOff(Topic.Goals), app.board.now.value.contents[Topic.Goals])

            see("Cerrar sesión")
            screen.onNodeWithText("Cerrar sesión").performScrollTo().performClick()
            see("Cerrar sesión", times = 2)
            screen.onAllNodesWithText("Cerrar sesión")[1].performClick()
            see("Usuario")
            await { free() == signedOut(Topic.Balance) && app.notifier.waiting().isEmpty() }
        }
    }
}
