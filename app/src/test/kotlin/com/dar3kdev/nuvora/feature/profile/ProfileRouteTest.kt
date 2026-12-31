package com.dar3kdev.nuvora.feature.profile

import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performTextReplacement
import com.dar3kdev.nuvora.feature.InsideApp
import com.dar3kdev.nuvora.navigation.Screen
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

private const val SESSION = "GET /api/auth/get-session"
private const val DEVICES = "GET /api/devices"

private fun device(id: String, name: String, here: Boolean) =
    """{"id":"$id","name":"$name","isApp":$here,"current":$here,"since":1798000000000,"lastUsed":1798000000000}"""

/** The user inside the whole app, with a server that answers what the test says. */
class ProfileRouteTest : InsideApp() {
    @Before
    fun signIn() = runBlocking { app.api.signIn("ana", "clave-de-prueba") }

    @Test
    fun `another name is seen at once`() = open(Screen.ProfileEditor) {
        see("Editar perfil")
        screen.onNodeWithText("Nombre").performTextReplacement("Ana María")
        val before = server.timesAsked(SESSION)
        server.answers[SESSION] = 200 to """{"user":{"id":"ana","name":"Ana María"}}"""
        touch("Guardar")
        see("Perfil actualizado")
        gone("Editar perfil")
        until("read again") { server.timesAsked(SESSION) > before }
        // The user name was not written, so it is not sent.
        assertTrue(sent("POST /api/auth/update-user").endsWith("""{"name":"Ana María","image":null}"""))
    }

    @Test
    fun `closes one of the other devices, and says when it cannot`() {
        val here = device("d1", "Mi teléfono", here = true)
        val route = "DELETE /api/devices/d2"
        server.answers[DEVICES] = 200 to "[$here,${device("d2", "Chrome en Windows", here = false)}]"
        server.answers[route] = 409 to """{"error":"Ahora no se puede."}"""
        open(Screen.Devices) {
            see("Chrome en Windows")
            touch("Cerrar")
            see("Ahora no se puede.")
            server.answers -= route
            server.answers[DEVICES] = 200 to "[$here]"
            touch("Cerrar")
            see("Sesión cerrada")
            gone("Chrome en Windows")
            see("Mi teléfono")
            assertEquals(2, server.timesAsked(route))
        }
    }

    @Test
    fun `closes all the others at once`() {
        val here = device("d1", "Mi teléfono", here = true)
        server.answers[DEVICES] =
            200 to "[$here,${device("d2", "Chrome en Windows", here = false)},${device("d3", "Tableta", here = false)}]"
        open(Screen.Devices) {
            see("Tableta")
            server.answers[DEVICES] = 200 to "[$here]"
            reach("Cerrar todas las demás")
            see("Las demás sesiones se cerraron")
            gone("Tableta")
            assertEquals(1, server.timesAsked("DELETE /api/devices"))
        }
    }
}
