package com.dar3kdev.nuvora.feature.movements

import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import com.dar3kdev.nuvora.feature.InsideApp
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Screen
import java.time.LocalDate
import java.util.concurrent.CountDownLatch
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

private const val CREATE = "POST /api/transactions"
private const val DELETE = "DELETE /api/transactions/t1"

/** The movements inside the whole app, with a server that answers what the test says. */
class MovementsRouteTest : InsideApp() {
    private val taxi = """{"id":"t1","type":"expense","amount":12000,"date":"${LocalDate.now()}","note":"Taxi","accountId":"a1",
        "accountName":"Efectivo","categoryId":"c1","categoryName":"Mercado","categoryIcon":"cart"}"""

    @Before
    fun signIn() {
        fun account(id: String, name: String) =
            """{"id":"$id","name":"$name","type":"cash","balance":90000,"reserved":0,"initialBalance":0,"archived":false}"""
        server.answers["GET /api/accounts"] = 200 to "[${account("a1", "Efectivo")},${account("a2", "Ahorros del mes")}]"
        server.answers["GET /api/categories"] = 200 to """[{"id":"c1","name":"Mercado","type":"expense","icon":"cart"}]"""
        server.answers["GET /api/transactions"] = 200 to "[$taxi]"
        runBlocking { app.api.signIn("ana", "clave-de-prueba") }
    }

    private fun write(amount: String) {
        see("Nuevo movimiento")
        screen.onNodeWithText("Valor").performTextInput(amount)
        reach("Mercado")
        reach("Efectivo")
        touch("Guardar")
    }

    @Test
    fun `writes an expense down, and remembers its account`() = open(Screen.Movement()) {
        val before = server.timesAsked("GET /api/summary")
        write("35000")
        see("Gasto guardado: $\u00A035.000 en Mercado")
        gone("Nuevo movimiento")
        assertTrue(""""amount":35000,"categoryId":"c1","accountId":"a1"""" in sent(CREATE))
        assertTrue(server.timesAsked("GET /api/summary") > before)
        assertEquals("a1", app.preferences.now.value.lastAccountId)
    }

    @Test
    fun `adding several, each one starts empty and is another`() {
        app.preferences.change { copy(keepAdding = true) }
        open(Screen.Movement()) {
            write("35000")
            until("empty") { !isSeen("35.000") }
            write("8000")
            until("both") { server.timesAsked(CREATE) == 2 }
            val ids = server.bodies.filter { it.startsWith(CREATE) }.map { Regex(""""id":"([^"]+)"""").find(it)!!.groupValues[1] }
            assertEquals(2, ids.distinct().size)
            see("Nuevo movimiento")
        }
    }

    @Test
    fun `one that came with its account closes, even when adding several`() {
        app.preferences.change { copy(keepAdding = true) }
        open(Screen.Movement(Kind.Transfer, accountId = "a2", amount = 5_000)) {
            touch("Transferir")
            see("Transferencia guardada: $\u00A05.000 a Ahorros del mes")
            gone("Nuevo movimiento")
            assertTrue(""""fromAccountId":"a1","toAccountId":"a2"""" in sent("POST /api/transfers"))
        }
    }

    @Test
    fun `without a connection it waits on the phone`() = open(Screen.Movement()) {
        see("Nuevo movimiento")
        server.plugged = false
        write("35000")
        see("Guardado en este teléfono, por enviar")
        see("Por enviar")
        assertEquals(0, server.timesAsked(CREATE))
        server.plugged = true
        reach("Enviar ahora")
        gone("Por enviar")
        assertEquals(1, server.timesAsked(CREATE))
    }

    @Test
    fun `turning the phone while it saves does not save it twice`() = open(Screen.Movement()) { activity ->
        val gate = CountDownLatch(1)
        server.held[CREATE] = gate
        write("35000")
        see("Guardando…")
        activity.recreate()
        see("Guardando…")
        gate.countDown()
        see("Gasto guardado: $\u00A035.000 en Mercado")
        gone("Nuevo movimiento")
        assertEquals(1, server.timesAsked(CREATE))
    }

    @Test
    fun `turning the phone while it saves one of several leaves the next one empty`() {
        app.preferences.change { copy(keepAdding = true) }
        open(Screen.Movement()) { activity ->
            val gate = CountDownLatch(1)
            server.held[CREATE] = gate
            write("35000")
            see("Guardando…")
            activity.recreate()
            see("Guardando…")
            gate.countDown()
            until("empty") { !isSeen("35.000") }
            see("Nuevo movimiento")
        }
    }

    @Test
    fun `corrects one`() = open(Screen.Movement(id = "t1")) {
        see("Editar movimiento")
        screen.onNodeWithText("Valor").performTextReplacement("15000")
        touch("Guardar")
        see("Gasto guardado: $\u00A015.000 en Mercado")
        gone("Editar movimiento")
        assertTrue(""""amount":15000""" in sent("PUT /api/transactions/t1"))
    }

    @Test
    fun `deletes one only after asking, or says why not`() = open(Screen.Movement(id = "t1")) {
        server.answers[DELETE] = 409 to """{"error":"Ahora no se puede."}"""
        see("Editar movimiento")
        delete()
        see("Ahora no se puede.")
        server.answers -= DELETE
        delete()
        see("Gasto eliminado")
        gone("Editar movimiento")
        assertEquals(2, server.timesAsked(DELETE))
    }

    private fun delete() {
        val before = server.timesAsked(DELETE)
        screen.onNodeWithContentDescription("Eliminar").performClick()
        see("¿Eliminar este gasto?")
        see("$\u00A012.000 en Mercado. El saldo de la cuenta se corrige solo.")
        assertEquals(before, server.timesAsked(DELETE))
        touch("Eliminar")
    }

    @Test
    fun `opens what was found`() = open(Screen.Search) {
        server.answers["GET /api/transactions/search"] =
            200 to """{"transactions":[$taxi],"count":1,"income":0,"expense":12000,"transfers":[]}"""
        see("Buscar")
        screen.onNodeWithText("Mercado, taxi, 25.000").performTextInput("tax")
        see("Taxi")
        screen.onAllNodesWithText("Taxi").onFirst().performScrollTo().performClick()
        see("Editar movimiento")
    }
}
