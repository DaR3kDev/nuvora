package com.dar3kdev.nuvora.feature

import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import com.dar3kdev.nuvora.navigation.Screen
import java.util.concurrent.CountDownLatch
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

private const val BUDGETS = "GET /api/budgets"
private const val RECURRING = "GET /api/recurring"
private const val SALARY = "GET /api/salary-plan"
private const val EMPTY = """"unassigned":{"used":0,"pocketed":0,"categories":[]}"""
private const val PLAN = """{"salary":2000000,"parts":[{"id":"s1","name":"Gastos","percent":50,"kind":"spend","categoryIds":[],"pocketId":null}]}"""

private fun rent(active: Boolean) = """[{"id":"r1","type":"expense","amount":900000,"date":"2027-01-05","note":"Arriendo","accountId":"a1",
    "accountName":"Efectivo","categoryId":"c1","categoryName":"Mercado","categoryIcon":"cart","frequency":"monthly","active":$active}]"""

/** Categories, budgets, what repeats and the salary inside the whole app, with a server that answers what the test says. */
class PlansRouteTest : InsideApp() {
    @Before
    fun signIn() {
        server.answers["GET /api/accounts"] =
            200 to """[{"id":"a1","name":"Efectivo","type":"cash","balance":90000,"reserved":0,"initialBalance":0,"archived":false}]"""
        server.answers["GET /api/categories"] = 200 to """[{"id":"c1","name":"Mercado","type":"expense","icon":"cart"}]"""
        server.answers[SALARY] = 200 to """{"plan":null,"total":0,"parts":[],$EMPTY}"""
        runBlocking { app.api.signIn("ana", "clave-de-prueba") }
    }

    private fun delete(question: String) {
        until("Eliminar") { screen.onAllNodes(hasContentDescription("Eliminar")).fetchSemanticsNodes().isNotEmpty() }
        screen.onNodeWithContentDescription("Eliminar").performClick()
        see(question)
        touch("Eliminar")
    }

    @Test
    fun `a category that is refused stays written, and is saved later with the same id`() = open(Screen.CategoryEditor()) {
        val route = "POST /api/categories"
        server.answers[route] = 409 to """{"error":"Ya tienes una con ese nombre."}"""
        see("Nueva categoría")
        screen.onNodeWithText("Nombre").performTextInput("Mascotas")
        touch("Guardar")
        see("Ya tienes una con ese nombre.")
        server.answers -= route
        touch("Guardar")
        see("Categoría creada: Mascotas")
        gone("Nueva categoría")
        val ids = server.bodies.filter { it.startsWith("$route ") }.map { Regex(""""id":"([^"]+)"""").find(it)!!.groupValues[1] }
        assertEquals(2, ids.size)
        assertEquals(1, ids.distinct().size)
    }

    @Test
    fun `corrects a category, and deletes it only after asking`() = open(Screen.Categories) {
        touch("Mercado")
        see("Editar categoría")
        touch("Guardar")
        see("Categoría actualizada")
        gone("Editar categoría")
        assertTrue(""""name":"Mercado"""" in sent("PUT /api/categories/c1"))
        touch("Mercado")
        see("Editar categoría")
        delete("¿Eliminar «Mercado»?")
        see("Categoría eliminada")
        gone("Editar categoría")
        assertEquals(1, server.timesAsked("DELETE /api/categories/c1"))
    }

    @Test
    fun `puts a budget, that is then in the list, and takes it away`() = open(Screen.Budgets) {
        touch("Crear presupuesto")
        see("Nuevo presupuesto")
        touch("Mercado")
        screen.onNodeWithText("Tope cada mes").performTextInput("400000")
        server.answers[BUDGETS] = 200 to """[{"id":"c1","name":"Mercado","limit":400000,"spent":0}]"""
        touch("Guardar")
        see("Presupuesto creado: $\u00A0400.000 al mes")
        gone("Nuevo presupuesto")
        assertTrue(sent("PUT /api/budgets/c1").endsWith("""{"limit":400000}"""))
        touch("Mercado")
        see("Editar presupuesto")
        server.answers[BUDGETS] = 200 to "[]"
        delete("¿Quitar el presupuesto de «Mercado»?")
        see("Presupuesto eliminado")
        see("Ponle un tope a tus gastos")
        assertEquals(1, server.timesAsked("DELETE /api/budgets/c1"))
    }

    @Test
    fun `pauses what repeats, and stops it`() {
        server.answers[RECURRING] = 200 to rent(active = true)
        open(Screen.RecurringList) {
            touch("Arriendo")
            see("Editar el que se repite")
            reach("Activo")
            server.answers[RECURRING] = 200 to rent(active = false)
            touch("Guardar")
            see("Movimiento en pausa. No se anotará hasta que lo reanudes")
            see("En pausa")
            assertTrue(""""active":false""" in sent("PUT /api/recurring/r1"))
            touch("Arriendo")
            see("Editar el que se repite")
            server.answers[RECURRING] = 200 to "[]"
            delete("¿Dejar de repetir este movimiento?")
            see("Ya no se repite")
            see("Anótalo una sola vez")
        }
    }

    @Test
    fun `shares the salary out, and takes it back`() = open(Screen.Salary) {
        touch("Elegir el reparto")
        see("Empezar con")
        server.answers[SALARY] = 200 to """{"plan":$PLAN,"total":2000000,"parts":[],$EMPTY}"""
        touch("Guardar")
        see("Reparto guardado")
        gone("Empezar con")
        assertTrue(""""name":"Necesidades","percent":50""" in sent("PUT /api/salary-plan"))
        touch("Cambiar el reparto")
        see("Tus partes cada mes")
        server.answers[SALARY] = 200 to """{"plan":null,"total":0,"parts":[],$EMPTY}"""
        delete("¿Eliminar el reparto?")
        see("Reparto eliminado")
        see("Reparte tu salario")
        assertEquals(1, server.timesAsked("DELETE /api/salary-plan"))
    }

    @Test
    fun `what fails after leaving a form is said as a notice`() = open(Screen.CategoryEditor()) {
        val gate = CountDownLatch(1)
        server.held["POST /api/categories"] = gate
        server.answers["POST /api/categories"] = 409 to """{"error":"Ya tienes una con ese nombre."}"""
        see("Nueva categoría")
        screen.onNodeWithText("Nombre").performTextInput("Mascotas")
        touch("Guardar")
        see("Guardando…")
        screen.onNodeWithContentDescription("Volver").performClick()
        gone("Nueva categoría")
        gate.countDown()
        see("Lo último no se completó. Ya tienes una con ese nombre.")
    }
}
