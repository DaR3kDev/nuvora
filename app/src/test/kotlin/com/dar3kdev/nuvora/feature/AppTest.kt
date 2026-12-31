package com.dar3kdev.nuvora.feature

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ComposeTimeoutException
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.ViewModelProvider
import androidx.test.core.app.ActivityScenario
import com.dar3kdev.nuvora.FakeProvider
import com.dar3kdev.nuvora.FakeServerApp
import com.dar3kdev.nuvora.MainActivity
import com.dar3kdev.nuvora.NuvoraViewModel
import com.dar3kdev.nuvora.UpdateState
import com.dar3kdev.nuvora.Updater
import com.dar3kdev.nuvora.data.Release
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.opening
import com.dar3kdev.nuvora.phoneKeys
import java.security.Security
import java.util.concurrent.CountDownLatch
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

/** What is kept out of the screens changes them at once. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = FakeServerApp::class)
class AppTest {
    @get:Rule val screen = createEmptyComposeRule()
    private val app = RuntimeEnvironment.getApplication() as FakeServerApp

    @Before
    fun signIn() {
        phoneKeys.clear()
        Security.addProvider(FakeProvider())
        app.server.answers["GET /api/accounts"] =
            200 to """[{"id":"a1","name":"Efectivo","type":"cash","balance":50000,"reserved":0,"initialBalance":50000,"archived":false}]"""
        runBlocking { app.api.signIn("ana", "clave-de-prueba") }
    }

    @After
    fun stop() {
        app.server.close()
        Security.removeProvider("AndroidKeyStore")
    }

    private fun until(what: String, done: () -> Boolean) = try {
        screen.waitUntil(10_000, done)
    } catch (_: ComposeTimeoutException) {
        val texts = screen.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsProperties.Text)).fetchSemanticsNodes()
        throw AssertionError("«$what» is not in ${texts.map { it.config[SemanticsProperties.Text] }}")
    }

    private fun see(text: String) = until(text) { screen.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }

    private fun touchIcon(name: String) {
        until(name) { screen.onAllNodesWithContentDescription(name).fetchSemanticsNodes().isNotEmpty() }
        screen.onNodeWithContentDescription(name).performClick()
    }

    private fun open(place: Place = Place(), test: (ActivityScenario<MainActivity>) -> Unit) =
        ActivityScenario.launch<MainActivity>(app.opening(place)).use(test)

    @Test
    fun `hides the amounts, and shows them again`() = open {
        touchIcon("Ocultar valores")
        touchIcon("Mostrar valores")
        touchIcon("Ocultar valores")
        screen.waitForIdle()
        assertEquals(true, app.preferences.now.value.hideAmounts)
    }

    @Test
    fun `locks when it is left, and opens with the PIN`() = open { activity ->
        see("Libre para gastar")
        runBlocking { app.lock.setPin("ana", "481526") }
        app.lock.update { copy(delay = 0) }
        screen.onNodeWithText("Libre para gastar").assertExists()
        activity.moveToState(Lifecycle.State.CREATED)
        activity.moveToState(Lifecycle.State.RESUMED)
        screen.onNodeWithText("Libre para gastar").assertDoesNotExist()
        screen.onNodeWithText("Escribe tu PIN de Nuvora").assertExists()
        for (digit in "481527") screen.onNodeWithText("$digit").performClick()
        see("Ese no es tu PIN.")
        for (digit in "481526") screen.onNodeWithText("$digit").performClick()
        see("Libre para gastar")
    }

    @Test
    fun `the recovery code is also behind the lock`() = open { activity ->
        see("Libre para gastar")
        runBlocking { app.lock.setPin("ana", "481526") }
        app.lock.update { copy(delay = 0) }
        activity.onActivity { ViewModelProvider(it)[NuvoraViewModel::class.java].createCode("clave-de-prueba") }
        see("Guarda este código")
        activity.moveToState(Lifecycle.State.CREATED)
        activity.moveToState(Lifecycle.State.RESUMED)
        screen.onNodeWithText("Guarda este código").assertDoesNotExist()
        screen.onNodeWithText("Escribe tu PIN de Nuvora").assertExists()
        for (digit in "481526") screen.onNodeWithText("$digit").performClick()
        see("Guarda este código")
    }

    @Test
    fun `turns a reminder on`() = open(Place(screen = Screen.Reminders)) {
        see("Presupuestos")
        screen.onNodeWithText("Presupuestos").assertIsOff().performClick()
        screen.onNodeWithText("Presupuestos").assertIsOn()
        assertEquals(true, app.reminders.now.value?.budgets)
    }

    @Test
    fun `tells that there is a new version until it is left for later`() = open {
        see("Libre para gastar")
        // The app of the tests does not look for versions by itself.
        val state = Updater::class.java.getDeclaredField("mutable").apply { isAccessible = true }.get(app.updater)
        @Suppress("UNCHECKED_CAST")
        (state as MutableStateFlow<UpdateState>).value = UpdateState(Release("9.0.0", 1, "", emptyList()))
        see("Hay una versión nueva de Nuvora")
        app.updater.postpone()
        until("gone") { screen.onAllNodesWithText("Hay una versión nueva de Nuvora").fetchSemanticsNodes().isEmpty() }
    }

    private fun gone(text: String) = until("gone: $text") { screen.onAllNodesWithText(text).fetchSemanticsNodes().isEmpty() }

    @Test
    fun `what is saved late closes its form, and no other screen`() = open(Place(screen = Screen.CategoryEditor())) { activity ->
        see("Nueva categoría")
        screen.onNodeWithText("Nombre").performTextInput("Mascotas")
        val answer = CountDownLatch(1)
        app.server.held["POST /api/categories"] = answer
        screen.onNodeWithText("Guardar").performClick()
        see("Guardando…")
        touchIcon("Volver")
        touchIcon("Perfil")
        see("Seguridad y datos")
        answer.countDown()
        see("Categoría creada: Mascotas")
        activity.onActivity { assertFalse(ViewModelProvider(it)[NuvoraViewModel::class.java].state.value.saving) }
        screen.waitForIdle()
        screen.onNodeWithText("Seguridad y datos").assertExists()
    }

    @Test
    fun `what is saved closes its form`() = open(Place(screen = Screen.CategoryEditor())) {
        see("Nueva categoría")
        screen.onNodeWithText("Nombre").performTextInput("Mascotas")
        screen.onNodeWithText("Guardar").performClick()
        gone("Nueva categoría")
        see("Libre para gastar")
    }

    @Test
    fun `what is saved while the phone turns closes its form`() = open(Place(screen = Screen.CategoryEditor())) { activity ->
        see("Nueva categoría")
        screen.onNodeWithText("Nombre").performTextInput("Mascotas")
        val answer = CountDownLatch(1)
        app.server.held["POST /api/categories"] = answer
        screen.onNodeWithText("Guardar").performClick()
        see("Guardando…")
        activity.recreate()
        see("Guardando…")
        answer.countDown()
        gone("Nueva categoría")
        see("Libre para gastar")
    }

    @Test
    fun `the history of a pocket says when it fails, and can be asked again`() {
        val route = "GET /api/pockets/p1/movements"
        app.server.answers["GET /api/pockets"] =
            200 to """[{"id":"p1","name":"Viaje","accountId":"a1","accountName":"Efectivo","balance":10,"status":"active"}]"""
        app.server.answers[route] = 500 to "{}"
        open(Place(screen = Screen.Pocket("p1"))) {
            see("Reintentar")
            app.server.answers -= route
            screen.onNodeWithText("Reintentar").performScrollTo().performClick()
            see("Aquí verás cada aporte, retiro y traslado.")
        }
    }

    @Test
    fun `leaving while the file is prepared does not close the app`() = open(Place(screen = Screen.ExportData)) { activity ->
        val route = "GET /api/export"
        val answer = CountDownLatch(1)
        app.server.answers[route] = 200 to """{"count":1,"csv":"a"}"""
        app.server.held[route] = answer
        touch("Descargar")
        until("asked") { app.server.timesAsked(route) == 1 }
        touchIcon("Volver")
        gone("Descargar datos")
        answer.countDown()
        until("answered") {
            var saving = true
            activity.onActivity { saving = ViewModelProvider(it)[NuvoraViewModel::class.java].state.value.saving }
            !saving
        }
        see("Libre para gastar")
    }

    private fun touch(text: String) {
        see(text)
        screen.onAllNodesWithText(text).onLast().performClick()
        screen.waitForIdle()
    }

    /** With every kind of account, and all that each one opens. */
    private fun walkTheAccounts() {
        app.server.answers["GET /api/accounts"] = 200 to """[
            {"id":"a1","name":"Efectivo","type":"cash","balance":50000,"reserved":20000,"initialBalance":50000,"archived":false},
            {"id":"a2","name":"Visa","type":"card","balance":-60000,"reserved":0,"initialBalance":0,"archived":false,"creditLimit":100000,"cutoffDay":15,"paymentDay":5},
            {"id":"a3","name":"Vieja","type":"bank","balance":0,"reserved":0,"initialBalance":0,"archived":true,"creditLimit":null,"cutoffDay":null,"paymentDay":null}]"""
        app.server.answers["GET /api/accounts/a2/card"] =
            200 to """{"status":{"toPay":60000,"paymentDate":"2027-01-05","next":0,"nextCutoff":"2027-01-15"}}"""
        open {
            touch("Cuentas")
            see("Total en tus cuentas")
            touch("Visa")
            see("Para pagar ahora")
            touchIcon("Volver")
            touch("Efectivo")
            see("Saldo")
            touchIcon("Editar cuenta")
            see("Editar cuenta")
            touchIcon("Volver")
            touchIcon("Volver")
            touch("Crear")
            see("Nueva cuenta")
            touchIcon("Volver")
            touch("Inicio")
            see("Libre para gastar")
        }
    }

    @Test
    fun `goes around the accounts`() = walkTheAccounts()

    @Test
    @Config(sdk = [36], qualifiers = "w360dp-h780dp-night-xxhdpi", fontScale = 1.3f, application = FakeServerApp::class)
    fun `goes around the accounts with large text in the dark`() = walkTheAccounts()
}
