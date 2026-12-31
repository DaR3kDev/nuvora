package com.dar3kdev.nuvora.feature

import android.graphics.Bitmap
import android.net.Uri
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipe
import androidx.core.app.ActivityOptionsCompat
import com.dar3kdev.nuvora.ExportDraft
import com.dar3kdev.nuvora.ImportDraft
import com.dar3kdev.nuvora.UpdateState
import com.dar3kdev.nuvora.data.Exported
import com.dar3kdev.nuvora.data.Release
import com.dar3kdev.nuvora.design.DayClock
import com.dar3kdev.nuvora.design.DaySchedule
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.UnderSky
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.Device
import com.dar3kdev.nuvora.domain.ImportedRow
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.domain.readTable
import com.dar3kdev.nuvora.feature.help.WelcomeScreen
import com.dar3kdev.nuvora.feature.home.ReminderOffer
import com.dar3kdev.nuvora.feature.home.UpdateNotice
import com.dar3kdev.nuvora.feature.importing.ExportScreen
import com.dar3kdev.nuvora.feature.importing.ImportActions
import com.dar3kdev.nuvora.feature.importing.ImportScreen
import com.dar3kdev.nuvora.feature.profile.DevicesScreen
import com.dar3kdev.nuvora.feature.profile.ProfileEditor
import com.dar3kdev.nuvora.feature.profile.ProfileScreen
import com.dar3kdev.nuvora.feature.session.ArrivalScreen
import com.dar3kdev.nuvora.feature.session.KeepCodeScreen
import com.dar3kdev.nuvora.feature.session.SignInActions
import com.dar3kdev.nuvora.feature.session.SignInScreen
import com.dar3kdev.nuvora.feature.session.SignInView
import com.dar3kdev.nuvora.feature.settings.PersonalizeScreen
import com.dar3kdev.nuvora.feature.settings.RemindersScreen
import com.dar3kdev.nuvora.feature.settings.WidgetsScreen
import com.dar3kdev.nuvora.feature.shared.NuvoraTheme
import com.dar3kdev.nuvora.feature.shared.Write
import com.dar3kdev.nuvora.feature.update.UpdateActions
import com.dar3kdev.nuvora.feature.update.UpdateScreen
import com.dar3kdev.nuvora.navigation.Place
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.Section
import com.dar3kdev.nuvora.notices.ReminderSettings
import com.dar3kdev.nuvora.platform.Preferences
import com.dar3kdev.nuvora.widgets.Topic
import com.dar3kdev.nuvora.widgets.WidgetContent
import com.dar3kdev.nuvora.widgets.WidgetSettings
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.OutputStream
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The way in, the profile and what is chosen there. Each one leaves its picture in `build/screens`. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = android.app.Application::class)
class ProfileScreensTest {
    @get:Rule val screen = createComposeRule()

    private val user = User("u", "Camila Rojas", 1, "camila", "symbol:fox", "2026-03-02T10:00:00.000Z")
    private val accounts = listOf(Account("a1", "Banco", AccountType.Bank, 185_000, 0, 0, false))
    private val categories = listOf(
        Category("c0", "Mercado", MovementType.Expense, "cart"),
        Category("c1", "Otros", MovementType.Expense, "other"),
        Category("s", "Salario", MovementType.Income, "work"),
    )
    private val pockets = listOf(Pocket("p1", "Viaje", 1_100_000, PocketStatus.Active, "a1", "Banco"))
    private var opened: Screen? = null
    private var written: String? = null
    private val write: Write = { notice, _, _ -> written = notice }

    private fun show(content: @Composable () -> Unit) = screen.setContent {
        NuvoraTheme { Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background, content = content) }
    }

    private fun picture(name: String) {
        screen.waitForIdle()
        val image = screen.onRoot().captureToImage().asAndroidBitmap()
        File("build/screens/$name.png").apply { parentFile?.mkdirs() }.outputStream()
            .use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun touch(text: String) = screen.onNodeWithText(text).performScrollTo().performClick()

    private fun arrive(hour: Float, name: String, isFirst: Boolean = true) {
        show {
            UnderSky(DayClock(DaySchedule(), hour * 60), isDark = false) {
                ArrivalScreen(isFirst, { said = "start" }, { said = "known" }, { said = "tour" })
            }
        }
        // Until the time of the landscape gets to now.
        screen.mainClock.advanceTimeBy(4_000)
        picture("llegada-$name")
    }

    private var said: String? = null

    @Test
    fun `receives the person at dawn`() {
        arrive(6.1f, "amanecer")
        screen.onNodeWithText("Empezar").performClick()
        assertEquals("start", said)
    }

    @Test
    fun `receives the person by day`() {
        arrive(11f, "dia", isFirst = false)
        screen.onNodeWithText("Mira cómo funciona").performClick()
        assertEquals("tour", said)
    }

    @Test
    fun `receives the person at sunset`() = arrive(17.8f, "atardecer")

    @Test
    fun `receives the person at night`() {
        arrive(22f, "noche")
        screen.onNodeWithText("Ya tengo cuenta").performClick()
        assertEquals("known", said)
    }

    @Test
    @Config(qualifiers = "w851dp-h393dp-land-xhdpi")
    fun `receives the person on a phone on its side`() {
        arrive(9f, "lado", isFirst = false)
        screen.onNodeWithText("Ya tengo cuenta").assertIsDisplayed()
    }

    @Test
    @Config(qualifiers = "w320dp-h568dp-xhdpi", fontScale = 1.5f)
    fun `receives the person on a small phone with large text`() {
        arrive(8f, "chica")
        touch("Ya tengo cuenta")
        assertEquals("known", said)
    }

    @Test
    @Config(qualifiers = "w800dp-h1280dp-xhdpi")
    fun `receives the person on a tablet`() = arrive(17f, "tableta")

    private val steps = listOf("Anotar su mercado", "Guardar para su viaje", "Poner un tope", "Terminar el día")

    @Test
    fun `tells what the app is for before the first sign-in`() {
        var isNew: Boolean? = null
        show { WelcomeScreen(signedIn = false) { isNew = it } }
        screen.onNodeWithText("Un cuaderno para tus cuentas").assertIsDisplayed()
        picture("bienvenida-1")
        for ((index, step) in steps.withIndex()) {
            screen.onNodeWithText(step).performClick()
            picture("bienvenida-${index + 2}")
        }
        screen.onNodeWithText("Y sabes cuánto puedes gastar").assertIsDisplayed()
        screen.onNodeWithText("Omitir").assertDoesNotExist()
        screen.onNodeWithText("Crear mi cuenta").performClick()
        assertEquals(true, isNew)
    }

    @Test
    fun `the welcome goes with the finger, also over its sky`() {
        show { WelcomeScreen(signedIn = true) {} }
        screen.onRoot().performTouchInput { swipe(Offset(width * 0.8f, height * 0.2f), Offset(width * 0.1f, height * 0.2f), 200) }
        screen.onNodeWithText("Guardar para su viaje").assertIsDisplayed()
        screen.onNodeWithContentDescription("Atrás").performClick()
        screen.onNodeWithText("Anotar su mercado").assertIsDisplayed()
    }

    @Test
    @Config(fontScale = 2f)
    fun `the welcome is also read with the largest text`() {
        show { WelcomeScreen(signedIn = false) {} }
        picture("bienvenida-letra-grande")
        for (step in steps) screen.onNodeWithText(step).assertIsDisplayed().performClick()
    }

    @Test
    @Config(qualifiers = "w320dp-h568dp-xhdpi")
    fun `the welcome fits in a small phone`() {
        show { WelcomeScreen(signedIn = false) {} }
        for (step in steps.take(2)) screen.onNodeWithText(step).performClick()
        picture("bienvenida-chica")
    }

    @Test
    @Config(qualifiers = "w851dp-h393dp-land-xhdpi")
    fun `the welcome fits in a phone on its side`() {
        show { WelcomeScreen(signedIn = false) {} }
        for (step in steps) screen.onNodeWithText(step).performClick()
        picture("bienvenida-lado")
    }

    @Test
    @Config(qualifiers = "w800dp-h1280dp-xhdpi")
    fun `the welcome fits in a tablet`() {
        show { WelcomeScreen(signedIn = true) {} }
        for (step in steps.take(3)) screen.onNodeWithText(step).performClick()
        picture("bienvenida-tableta")
    }

    @Test
    fun `creates an account only with a good user and password`() {
        var made: Pair<String, String>? = null
        show { SignInScreen(false, null, SignInActions({ _, _ -> }, { user, password -> made = user to password }), SignInView.New) }
        screen.onNodeWithText("Usuario").performTextInput("ana maría")
        touch("Crear cuenta")
        screen.onNodeWithText("Usa letras, números, puntos o guiones, sin espacios.").assertIsDisplayed()
        picture("crear-cuenta")
        assertNull(made)
        touch("Ya tengo cuenta")
        touch("Olvidé mi contraseña")
        screen.onNodeWithText("Recupera tu acceso").assertIsDisplayed()
        touch("Cambiar contraseña")
        screen.onNodeWithText("Escribe tu usuario.").assertIsDisplayed()
    }

    @Test
    fun `gives the code to keep`() {
        show { KeepCodeScreen("ABCD-EFGH-JKLM-NPQR") {} }
        screen.onNodeWithText("ABCD-EFGH\nJKLM-NPQR").assertIsDisplayed()
        picture("codigo")
    }

    @Test
    fun `opens every setting from the profile, and asks before signing out`() {
        var out = false
        show { ProfileScreen(user, true, "3.1.0", false, { opened = it }, { out = true }, {}) }
        picture("perfil")
        touch("Recordatorios")
        assertEquals(Screen.Reminders, opened)
        touch("Eliminar cuenta")
        assertEquals(Screen.DeleteAccount, opened)
        touch("Cerrar sesión")
        picture("perfil-salir")
        screen.onAllNodesWithText("Cerrar sesión")[1].performClick()
        assertTrue(out)
    }

    @Test
    fun `edits the profile`() {
        show { ProfileEditor(user, FormState(), write, {}) }
        picture("perfil-editar")
    }

    @Test
    fun `closes other devices`() {
        val now = System.currentTimeMillis()
        val devices = listOf(
            Device("1", "Android", true, true, now - 90_000_000, now), Device("2", "Chrome en Windows", false, false, now - 900_000_000, now - 90_000_000),
        )
        show { DevicesScreen(devices, FormState(), write, {}, {}) }
        screen.onNodeWithText("Chrome en Windows").assertIsDisplayed()
        picture("dispositivos")
    }

    @Test
    fun `personalizes the app`() {
        var now = Preferences()
        show { PersonalizeScreen(accounts, pockets, { now = now.it() }, {}, {}) }
        picture("personalizar")
        touch("Inicio")
        picture("personalizar-inicio")
        screen.onAllNodesWithText("Cajitas")[0].performClick()
        picture("personalizar-cajitas")
        touch("Anotar")
        picture("personalizar-anotar")
        assertEquals(Preferences(), now)
    }

    @Test
    fun `turns a reminder on only with permission`() {
        var allowed = false
        var settings = ReminderSettings("u").usual()
        show { RemindersScreen(settings, true, { it(allowed) }, { settings = it }, {}, {}, {}) }
        picture("recordatorios")
        touch("Tres")
        assertEquals(3, settings.times)
        // Turning off does not need it.
        touch("Presupuestos")
        assertEquals(false, settings.budgets)
        touch("Probar aviso")
        screen.onNodeWithText("Abrir ajustes").assertIsDisplayed()
        allowed = true
        touch("Probar aviso")
        screen.onNodeWithText("Abrir ajustes").assertDoesNotExist()
    }

    @Test
    fun `chooses what the widgets show`() {
        var settings = WidgetSettings("u", setOf(Topic.Favorites, Topic.Balance))
        val content = WidgetContent(
            "Libre para gastar", "Al 29 de diciembre, 10:05", Place(Section.Home), "$ 750.000",
            WidgetContent.Share(0.75f, "De $ 1.000.000 en tus cuentas"), listOf(WidgetContent.Line("Viaje", "$ 250.000", Place())), true,
        )
        show { WidgetsScreen(settings, pockets, mapOf(Topic.Balance to content), { settings = it }, {}) }
        picture("widgets")
        screen.onAllNodesWithText("Viaje")[0].performScrollTo().performClick()
        assertEquals(setOf("p1"), settings.favorites)
        screen.onNodeWithText("De $ 1.000.000 en tus cuentas").performScrollTo()
        picture("widgets-ejemplo")
        touch("Metas de ahorro")
        assertTrue(Topic.Goals in settings.shown)
    }

    @Test
    fun `updates the app`() {
        val release = Release("3.1.0", 24_000_000, "", listOf("Avisos más claros.", "La app abre más rápido."))
        var installed = false
        show { UpdateScreen(UpdateState(release), UpdateActions({}, { installed = true }, {}), {}, canUpdate = true) }
        picture("actualizar")
        touch("Actualizar")
        assertTrue(installed)
    }

    @Test
    fun `tells how much of a version has arrived`() {
        show { UpdateScreen(UpdateState(Release("3.1.0", 1, "", emptyList()), percent = 42), UpdateActions({}, {}, {}), {}, canUpdate = true) }
        screen.onNodeWithText("Descargando, 42 %").assertIsDisplayed()
        picture("actualizar-descarga")
    }

    @Test
    fun `imports what the file has`() {
        val draft = ImportDraft().apply {
            open("extracto.csv", readTable("Fecha;Descripción;Valor\n2026-01-02;Tienda;-45.000\n2026-01-03;Nómina;2.000.000\nTotal;;1")!!)
        }
        var sent = emptyList<ImportedRow>()
        var undone = false
        val actions = ImportActions({ sent = it }, { undone = true }, {})
        show { ImportScreen(draft, accounts, categories, FormState(), actions, {}, {}) }
        picture("importar")
        // No category of theirs is for any income: it has to be chosen.
        screen.onNodeWithText("Elige una categoría para los ingresos.").assertExists()
        touch("Salario")
        touch("Importar 2 movimientos")
        assertEquals(listOf("c1", "s"), sent.map { it.categoryId })
        draft.added = listOf("1")
        touch("Deshacer lo importado")
        assertTrue(undone)
        draft.sent = 2
        screen.onNodeWithText("1 ya estaba y no se repitió").assertIsDisplayed()
        picture("importar-listo")
    }

    @Test
    fun `downloads everything`() {
        var said = ""
        val draft = ExportDraft()
        show { ExportScreen(draft, FormState(), { draft.ready = Exported(0, "") }, { said = it }, {}) }
        picture("descargar")
        touch("Descargar")
        screen.waitForIdle()
        assertEquals("Todavía no tienes movimientos para descargar", said)
    }

    /** Chooses files at once, or later. */
    private class Chooser(var answer: Uri?) : ActivityResultRegistryOwner {
        var code: Int? = null
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {
                code = requestCode
                if (answer != null) dispatchResult(requestCode, answer)
            }
        }
    }

    private val target = Uri.parse("content://files/nuvora.csv")

    private fun download(draft: ExportDraft, chooser: Chooser, file: OutputStream?): () -> String {
        var said = ""
        shadowOf(RuntimeEnvironment.getApplication().contentResolver).registerOutputStreamSupplier(target) { file ?: throw SecurityException("No") }
        show {
            CompositionLocalProvider(LocalActivityResultRegistryOwner provides chooser) {
                ExportScreen(draft, FormState(), { draft.ready = Exported(2, "uno,dos") }, { said = it }, {})
            }
        }
        return { said }
    }

    @Test
    fun `writes the file that was chosen`() {
        val (draft, file) = ExportDraft() to ByteArrayOutputStream()
        val said = download(draft, Chooser(target), file)
        touch("Descargar")
        screen.waitUntil(5_000) { said().isNotEmpty() }
        assertEquals("Archivo listo, con 2 movimientos" to "uno,dos", said() to "$file")
        assertNull(draft.ready)
    }

    @Test
    fun `asks again for the file when the app was closed while choosing`() {
        val (draft, file) = ExportDraft() to ByteArrayOutputStream()
        val chooser = Chooser(null)
        val said = download(draft, chooser, file)
        touch("Descargar")
        screen.waitForIdle()
        // What was in memory is gone.
        draft.ready = null
        screen.runOnUiThread { chooser.activityResultRegistry.dispatchResult(chooser.code!!, target) }
        screen.waitForIdle()
        screen.waitUntil(5_000) { said().isNotEmpty() }
        assertEquals("uno,dos", "$file")
    }

    @Test
    fun `says when the file cannot be written`() {
        val said = download(ExportDraft(), Chooser(target), null)
        touch("Descargar")
        screen.waitUntil(5_000) { said().isNotEmpty() }
        assertEquals("No se pudo guardar el archivo. Inténtalo de nuevo.", said())
    }

    @Test
    fun `offers the reminders and a new version on the first screen`() {
        var answer: Boolean? = null
        show {
            androidx.compose.foundation.layout.Column {
                UpdateNotice("3.1.0", {}) { opened = it }
                ReminderOffer { answer = it }
            }
        }
        picture("inicio-ofertas")
        screen.onNodeWithText("Ver").performClick()
        screen.onNodeWithText("Sí, avísame").performClick()
        assertEquals(Screen.Update to true, opened to answer)
    }

    @Test
    @Config(qualifiers = "+night")
    fun `the profile is also drawn in the dark`() {
        show { ProfileScreen(user, false, null, false, {}, {}, {}) }
        picture("perfil-oscuro")
    }
}
