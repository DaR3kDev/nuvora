package com.dar3kdev.nuvora.feature.accounts

import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import com.dar3kdev.nuvora.feature.InsideApp
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate
import java.util.concurrent.CountDownLatch
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

private const val ARCHIVE = "PUT /api/accounts/a2/status"
private const val DELETE = "DELETE /api/accounts/a2"
private const val CARD = "GET /api/accounts/a2/card"

private fun visa(name: String = "Visa", days: Boolean = false, archived: Boolean = false) =
    """{"id":"a2","name":"$name","type":"card","balance":-60000,"reserved":0,"initialBalance":0,"archived":$archived""" +
        (if (days) ""","cutoffDay":15,"paymentDay":5}""" else "}")

/** The accounts inside the whole app, with a server that answers what the test says. */
class AccountsRouteTest : InsideApp() {
    @Before
    fun signIn() {
        accounts(visa())
        server.answers[CARD] =
            200 to """{"status":{"toPay":60000,"paymentDate":"2027-01-05","next":0,"nextCutoff":"2027-01-15"}}"""
        runBlocking { app.api.signIn("ana", "clave-de-prueba") }
    }

    private fun accounts(vararg others: String) {
        val cash = """{"id":"a1","name":"Efectivo","type":"cash","balance":90000,"reserved":0,"initialBalance":0,"archived":false}"""
        server.answers["GET /api/accounts"] = 200 to "[${(listOf(cash) + others).joinToString()}]"
    }

    private fun edit() {
        see("Pagar tarjeta")
        screen.onNodeWithContentDescription("Editar cuenta").performClick()
        see("Editar cuenta")
    }

    @Test
    fun `creates an account`() = open(Screen.AccountEditor()) {
        touch("Guardar")
        see("Escribe un nombre para la cuenta.")
        assertEquals(0, server.timesAsked("POST /api/accounts"))
        screen.onNodeWithText("Nombre").performTextInput("Billetera")
        val before = server.timesAsked("GET /api/summary")
        touch("Guardar")
        see("Cuenta creada: Billetera")
        see("Libre para gastar")
        assertTrue(""""name":"Billetera","type":"cash"""" in sent("POST /api/accounts"))
        assertTrue(server.timesAsked("GET /api/summary") > before)
    }

    @Test
    fun `with its days, a card says what to pay`() = open(Screen.Account("a2")) {
        edit()
        assertEquals(0, server.timesAsked(CARD))
        screen.onNodeWithText("Día de corte (opcional)").performScrollTo().performTextInput("15")
        screen.onNodeWithText("Día de pago (opcional)").performScrollTo().performTextInput("5")
        accounts(visa(days = true))
        touch("Guardar")
        see("Cuenta actualizada")
        see("Para pagar ahora")
        assertTrue(""""cutoffDay":15,"paymentDay":5""" in sent("PUT /api/accounts/a2"))
    }

    @Test
    fun `archives one, or says why not`() = open(Screen.Account("a2")) {
        server.answers[ARCHIVE] = 409 to """{"error":"Todavía tiene saldo."}"""
        reach("Archivar")
        reach("Archivar cuenta")
        see("Todavía tiene saldo.")
        server.answers -= ARCHIVE
        accounts(visa(archived = true))
        reach("Archivar cuenta")
        see("Cuenta archivada")
        see("Reactivar")
        gone("Todavía tiene saldo.")
        assertTrue(server.bodies.last { it.startsWith(ARCHIVE) }.endsWith("""{"archived":true}"""))
        reach("Reactivar")
        see("Cuenta activa")
        assertTrue(server.bodies.last { it.startsWith(ARCHIVE) }.endsWith("""{"archived":false}"""))
    }

    @Test
    fun `deletes one only after asking, and leaves its screen too`() = open(Screen.Account("a2")) {
        edit()
        server.answers[DELETE] = 409 to """{"error":"Tiene movimientos."}"""
        delete()
        see("Tiene movimientos.")
        see("Editar cuenta")
        server.answers -= DELETE
        accounts()
        delete()
        see("Cuenta eliminada")
        see("Libre para gastar")
        assertEquals(2, server.timesAsked(DELETE))
    }

    private fun delete() {
        val before = server.timesAsked(DELETE)
        screen.onNodeWithContentDescription("Eliminar").performClick()
        see("¿Eliminar «Visa»?")
        assertEquals(before, server.timesAsked(DELETE))
        touch("Eliminar")
    }

    @Test
    fun `what is deleted late does not close another screen`() = open(Screen.Account("a2")) {
        val gate = CountDownLatch(1)
        server.held[DELETE] = gate
        edit()
        delete()
        until("sent") { server.timesAsked(DELETE) == 1 }
        screen.onNodeWithContentDescription("Volver").performClick()
        see("Pagar tarjeta")
        gate.countDown()
        see("Cuenta eliminada")
        // Still there: the server of the test did not take it away.
        see("Pagar tarjeta")
    }

    @Test
    fun `shows the debts that moved its money`() {
        val today = LocalDate.now()
        server.answers["GET /api/debts"] =
            200 to """[{"id":"d1","kind":"owe","person":"Laura","amount":7000,"date":"$today","accountId":"a1","paid":0,"payments":[]}]"""
        open(Screen.Account("a1")) { see("Deudas y préstamos") }
    }
}
