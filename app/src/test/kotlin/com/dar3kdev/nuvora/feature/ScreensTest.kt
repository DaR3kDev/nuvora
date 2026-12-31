package com.dar3kdev.nuvora.feature

import android.graphics.Bitmap
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotDisplayed
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.StateRestorationTester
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
import androidx.compose.ui.test.swipeUp
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.State
import com.dar3kdev.nuvora.data.Waiting
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.design.Landscape
import com.dar3kdev.nuvora.design.Scenery
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountInput
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.CardStatus
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.CategoryTotal
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketMoveType
import com.dar3kdev.nuvora.domain.PocketMovement
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.Summary
import com.dar3kdev.nuvora.domain.Transaction
import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.domain.Transfer
import com.dar3kdev.nuvora.domain.User
import com.dar3kdev.nuvora.feature.accounts.AccountEditor
import com.dar3kdev.nuvora.feature.accounts.AccountScreen
import com.dar3kdev.nuvora.feature.movements.MovementEditor
import com.dar3kdev.nuvora.feature.pockets.PocketMoveEditor
import com.dar3kdev.nuvora.feature.pockets.PocketScreen
import com.dar3kdev.nuvora.feature.session.SignInActions
import com.dar3kdev.nuvora.feature.session.SignInScreen
import com.dar3kdev.nuvora.feature.shared.Asked
import com.dar3kdev.nuvora.feature.shared.Create
import com.dar3kdev.nuvora.feature.shared.NuvoraTheme
import com.dar3kdev.nuvora.feature.shared.WaitingActions
import com.dar3kdev.nuvora.feature.shared.Write
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Screen
import com.dar3kdev.nuvora.navigation.Section
import java.io.File
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Uses the screens as a person would, and leaves a picture of each one in `build/screens`. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = android.app.Application::class)
class ScreensTest {
    @get:Rule val screen = createComposeRule()

    private val today = LocalDate.now().toString()
    private val accounts = listOf(
        Account("a1", "Efectivo", AccountType.Cash, 185_000, 0, 0, false),
        Account("a2", "Cuenta de ahorros", AccountType.Savings, 5_325_000, 1_650_000, 0, false),
        Account("a3", "Visa", AccountType.Card, -660_000, 0, 0, false, creditLimit = 3_000_000),
    )
    private val icons = mapOf(
        "Mercado" to "cart", "Comida" to "food", "Transporte" to "transport", "Salud" to "health",
        "Servicios" to "bills", "Arriendo" to "rent", "Mascotas" to "pets",
    )
    private val categories = icons.entries.mapIndexed { index, (name, icon) ->
        Category("c$index", name, MovementType.Expense, icon)
    } + Category("s", "Salario", MovementType.Income, "work")
    private val book = Book(
        Month("2026-12"),
        Summary(
            4_850_000, 1_650_000, 3, 3_800_000, 1_215_000,
            listOf(
                CategoryTotal("c5", "Arriendo", "rent", 780_000),
                CategoryTotal("c0", "Mercado", "cart", 285_000),
                CategoryTotal("c2", "Transporte", "transport", 150_000),
            ),
        ),
        listOf(
            Transaction("t1", MovementType.Expense, 45_000, today, "", "a1", "Efectivo", "c0", "Mercado", "cart"),
            Transaction("t2", MovementType.Expense, 12_000, today, "Taxi", "a1", "Efectivo", "c2", "Transporte", "transport"),
            Transaction("t3", MovementType.Income, 3_800_000, "2026-12-01", "Sueldo", "a2", "Cuenta de ahorros", "s", "Salario", "work"),
        ),
        listOf(Transfer("f1", 200_000, "2026-12-15", "", "a2", "a1", "Cuenta de ahorros", "Efectivo")),
        categories,
        accounts,
        listOf(
            Pocket("p1", "Viaje a Cartagena", 1_100_000, PocketStatus.Active, "a2", "Cuenta de ahorros", goalAmount = 2_000_000, autoAmount = 200_000, autoDay = 5),
            Pocket("p2", "Emergencias", 550_000, PocketStatus.Paused, "a2", "Cuenta de ahorros"),
        ),
    )
    private val signedIn = State(signedIn = true, user = User("u", "Camila"), book = book)

    private var opened: Screen? = null
    private var written: String? = null
    private var sent = false
    private var discarded: String? = null
    private val write: Write = { notice, _, _ -> written = notice }
    private val create: Create = { notice, _, _ -> written = notice }

    private fun show(content: @Composable () -> Unit) = screen.setContent {
        NuvoraTheme { Surface(color = MaterialTheme.colorScheme.background, content = content) }
    }

    private fun picture(name: String) {
        val file = File("build/screens/$name.png").apply { parentFile?.mkdirs() }
        val image = screen.onRoot().captureToImage().asAndroidBitmap()
        file.outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun sections(state: State = signedIn, first: Section = Section.Home, onMonth: (Month?) -> Unit = {}) = show {
        Sections(state, rememberPagerState(first.ordinal) { 4 }, { opened = it }, onMonth, {}, WaitingActions({ sent = true }, { discarded = it }))
    }

    @Test
    fun `signs in with what was written`() {
        var sent: Pair<String, String>? = null
        show { SignInScreen(busy = false, error = null, SignInActions({ user, password -> sent = user to password })) }
        screen.onNodeWithText("Usuario").performTextInput("camila")
        screen.onNodeWithText("Contraseña").performTextInput("clave-de-prueba")
        picture("entrar")
        screen.onNodeWithText("Entrar").performClick()
        assertEquals("camila" to "clave-de-prueba", sent)
    }

    @Test
    fun `goes from one section to another`() {
        var month: Month? = null
        sections(onMonth = { month = it })
        screen.onNodeWithText("$\u00A03.200.000").assertIsDisplayed()
        picture("inicio")
        screen.onNodeWithContentDescription("Mes anterior").performClick()
        assertEquals("2026-11", month?.key)
        screen.onNodeWithContentDescription("Registrar movimiento").performClick()
        assertEquals(Screen.Movement(), opened)
        screen.onNodeWithText("Movimientos").performClick()
        screen.onNodeWithText("Taxi").assertIsDisplayed()
        picture("movimientos")
        screen.onNodeWithText("Transferencia").performClick()
        assertEquals(Screen.Movement(Kind.Transfer, "f1"), opened)
    }

    @Test
    fun `tells what is waiting for a connection`() {
        val taxi = TransactionInput(MovementType.Expense, 12_000, "c2", "a1", today, "Taxi")
        val waiting = listOf(
            Waiting("w1", "Taxi", taxi),
            Waiting("w2", "Pan", taxi.copy(note = "Pan"), problem = "Esa cuenta ya no existe."),
        )
        sections(signedIn.copy(offline = true, readOn = today, waiting = waiting))
        screen.onNodeWithText("Sin conexión. Lo que ves es de hoy.").assertIsDisplayed()
        picture("inicio-sin-conexion")
        screen.onNodeWithText("Enviar ahora").performScrollTo().performClick()
        assertEquals(true, sent)
        screen.onNodeWithText("Descartar").performScrollTo().performClick()
        screen.onAllNodesWithText("Descartar")[1].performClick()
        assertEquals("w2", discarded)
    }

    @Test
    fun `shows the pockets`() {
        sections(first = Section.Pockets)
        picture("cajitas")
        screen.onNodeWithText("Emergencias").performClick()
        assertEquals(Screen.Pocket("p2"), opened)
    }

    @Test
    fun `groups the smallest pockets`() {
        val many = (1..7).map { Pocket("q$it", "Cajita $it", 800_000L - it * 100_000, PocketStatus.Active, "a2", "Cuenta de ahorros", goalAmount = 700_000) }
        sections(signedIn.copy(book = book.copy(pockets = many)))
        screen.onNodeWithText("Cajita 4").performScrollTo().assertIsDisplayed()
        screen.onNodeWithText("Cajita 5").assertDoesNotExist()
        picture("inicio-muchas-cajitas")
        screen.onNodeWithText("Otras 3 cajitas").performClick()
        screen.onNodeWithText("Apartado en cajitas").assertIsDisplayed()
        picture("cajitas-muchas")
    }

    @Test
    fun `explains what is free to spend`() {
        sections()
        screen.onNodeWithContentDescription("Qué significa libre para gastar").performClick()
        assertEquals(Screen.Help, opened)
    }

    @Test
    fun `goes back to the beginning of the open section`() {
        sections()
        screen.onRoot().performTouchInput { swipeUp() }
        screen.onNodeWithText("Libre para gastar").assertIsNotDisplayed()
        screen.onNodeWithText("Inicio").performClick()
        screen.onNodeWithText("Libre para gastar").assertIsDisplayed()
    }

    @Test
    fun `pays what is due of a card`() {
        val due = CardStatus(120_000, "2027-01-05", 300_000, "2027-01-20")
        show { AccountScreen(accounts[2], book, FormState(), false, {}, { opened = it }, {}, {}, due) }
        picture("cuenta-tarjeta")
        screen.onNodeWithText("Pagar tarjeta").performClick()
        assertEquals(Screen.Movement(Kind.Transfer, accountId = "a3", amount = 120_000), opened)
    }

    @Test
    fun `starts a payment with its amount`() {
        show { MovementEditor(Screen.Movement(Kind.Transfer, accountId = "a3", amount = 120_000), book, emptyList(), FormState(), write, create, {}, {}) }
        screen.onAllNodesWithText("Efectivo")[0].performClick()
        screen.onAllNodesWithText("Transferir")[1].performClick()
        assertEquals("Transferencia guardada: $\u00A0120.000 a Visa", written)
    }

    @Test
    fun `offers what was usual the month before`() {
        val bus = (10..12).map { Transaction("b$it", MovementType.Expense, 3_200, "2026-11-$it", "Bus", "a1", "Efectivo", "c2", "Transporte", "transport") }
        show { MovementEditor(Screen.Movement(), book, emptyList(), FormState(), write, create, {}, {}, earlier = bus) }
        screen.onNodeWithText("Bus, $\u00A03.200").performScrollTo().performClick()
        screen.onNodeWithText("Guardar").performClick()
        assertEquals("Gasto guardado: $\u00A03.200 en Transporte", written)
    }

    @Test
    @Config(qualifiers = "w1280dp-h800dp-land-mdpi")
    fun `is drawn on a tablet`() {
        sections(first = Section.Pockets)
        picture("tableta-cajitas")
    }

    /** Slowly, as with a finger, and with a picture of every stop. */
    private fun walkDown(name: String, stops: Int = 3) = repeat(stops) {
        screen.onRoot().performTouchInput {
            swipe(center, center - Offset(0f, height * 0.22f), 600)
        }
        picture("scroll-$name-${it + 1}")
        seeOnlyPageUnderTheLand()
    }

    /** At the edge of the screen, where the page starts there is no more land. */
    private fun seeOnlyPageUnderTheLand() {
        val image = screen.onRoot().captureToImage().toPixelMap()
        val page = image[1, image.height - 1]
        val start = (0 until image.height).first { image[1, it] == page }
        val wrong = (start until image.height).filter { image[1, it] != page }
        assertEquals("From $start", emptyList<Int>(), wrong)
    }

    @Test
    fun `comes back to where it was, with the clock covered`() {
        val restoration = StateRestorationTester(screen)
        restoration.setContent {
            NuvoraTheme {
                Surface(color = MaterialTheme.colorScheme.background) {
                    Sections(signedIn, rememberPagerState { 4 }, {}, {}, {}, WaitingActions({}, {}))
                }
            }
        }
        repeat(3) { screen.onRoot().performTouchInput { swipe(center, center - Offset(0f, height * 0.22f), 600) } }
        val before = screen.onRoot().captureToImage().toPixelMap()
        restoration.emulateSavedInstanceStateRestore()
        seeOnlyPageUnderTheLand()
        val after = screen.onRoot().captureToImage().toPixelMap()
        assertEquals(before[1, 1], after[1, 1])
        screen.onNodeWithText("Libre para gastar").assertDoesNotExist()
    }

    @Test
    fun `goes down without losing its place`() {
        sections()
        walkDown("inicio")
    }

    @Test
    @Config(qualifiers = "w320dp-h568dp-xhdpi")
    fun `fits in a small phone`() {
        sections()
        picture("chico-inicio")
        walkDown("chico", 2)
        screen.onNodeWithText("Cajitas").performClick()
        picture("chico-cajitas")
    }

    @Test
    @Config(qualifiers = "w851dp-h393dp-land-xhdpi")
    fun `fits in a phone on its side`() {
        sections()
        picture("lado-inicio")
        walkDown("lado", 2)
    }

    @Test
    @Config(qualifiers = "w851dp-h393dp-land-xhdpi")
    fun `a form fits in a phone on its side`() {
        show { MovementEditor(Screen.Movement(), book, emptyList(), FormState(), write, create, {}, {}) }
        picture("lado-gasto")
    }

    @Test
    fun `draws the landscapes`() {
        show { Column { for (one in Scenery.entries) Landscape(one, Modifier.padding(8.dp)) } }
        picture("paisajes")
    }

    @Test
    fun `shows the accounts`() {
        sections(first = Section.Accounts)
        picture("cuentas")
        screen.onNodeWithText("Visa").performClick()
        assertEquals(Screen.Account("a3"), opened)
    }

    @Test
    @Config(qualifiers = "+night")
    fun `is also drawn in the dark`() {
        sections()
        picture("inicio-oscuro")
    }

    @Test
    @Config(fontScale = 2f)
    fun `is drawn with the largest text`() {
        sections()
        picture("inicio-letra-grande")
    }

    @Test
    fun `tells how to start and what went wrong`() {
        val nothing = Book(Month("2026-12"), Summary(0, 0, 0, 0, 0, emptyList()), emptyList(), emptyList(), categories, emptyList(), emptyList())
        sections(State(signedIn = true, book = nothing, loadError = "No hay conexión con el servidor."))
        screen.onNodeWithText("Reintentar").assertIsDisplayed()
        picture("inicio-vacio")
        screen.onNodeWithText("Crear cuenta").performClick()
        assertEquals(Screen.AccountEditor(), opened)
    }

    @Test
    fun `writes an expense down only when it is complete`() {
        show { MovementEditor(Screen.Movement(), book, emptyList(), FormState(), write, create, {}, {}) }
        screen.onNodeWithText("Guardar").performClick()
        screen.onNodeWithText("Escribe un valor mayor que cero.").assertIsDisplayed()
        screen.onNodeWithText("Valor").performTextInput("35000")
        screen.onNodeWithText("Mercado").performClick()
        screen.onNodeWithText("Elige una cuenta.").assertIsDisplayed()
        screen.onNodeWithText("Visa").performScrollTo().performClick()
        screen.onNodeWithText("12").performScrollTo().performClick()
        picture("gasto-cuotas")
        screen.onNodeWithText("35.000").performScrollTo()
        picture("gasto")
        assertEquals(null, written)
        screen.onNodeWithText("Guardar").performClick()
        assertEquals("Gasto guardado: $\u00A035.000 en Mercado", written)
    }

    @Test
    fun `transfers between accounts`() {
        show { MovementEditor(Screen.Movement(Kind.Transfer, accountId = "a3"), book, emptyList(), FormState(), write, create, {}, {}) }
        screen.onNodeWithText("Valor").performTextInput("100000")
        // First where it comes from, and then where it goes.
        screen.onAllNodesWithText("Efectivo")[0].performClick()
        picture("transferencia")
        // The first one is the type.
        screen.onAllNodesWithText("Transferir")[1].performClick()
        assertEquals("Transferencia guardada: $\u00A0100.000 a Visa", written)
    }

    @Test
    fun `shows a pocket and moves its money`() {
        var chosen: PocketStatus? = null
        val history = listOf(
            PocketMovement("m1", PocketMoveType.Deposit, "manual", 500_000, "p1", note = "Prima", date = today),
            PocketMovement("m2", PocketMoveType.Withdrawal, "manual", 50_000, null, note = "", date = "2026-12-10"),
        )
        show { PocketScreen(book.pockets[0], book.pockets, Asked(history), FormState(), { opened = it }, { chosen = it }, {}, {}, {}) }
        picture("cajita")
        screen.onNodeWithText("Retirar").performClick()
        assertEquals(Screen.PocketMove("p1", PocketMoveType.Withdrawal), opened)
        screen.onNodeWithText("Estado").performScrollTo().performClick()
        screen.onNodeWithText("Pausar").performScrollTo().performClick()
        assertEquals(PocketStatus.Paused, chosen)
    }

    @Test
    fun `does not take more than the pocket has`() {
        show { PocketMoveEditor(Screen.PocketMove("p2", PocketMoveType.Withdrawal), book, FormState(), { _, _, _ -> sent = true }, {}) }
        screen.onNodeWithText("Valor").performTextInput("900000")
        screen.onNodeWithText("Retirar").performClick()
        screen.onNodeWithText("«Emergencias» solo tiene $\u00A0550.000.").assertIsDisplayed()
        assertEquals(false, sent)
    }

    @Test
    fun `shows an account`() {
        show { AccountScreen(accounts[1], book, FormState(), false, {}, { opened = it }, {}, {}) }
        picture("cuenta")
        screen.onNodeWithContentDescription("Editar cuenta").performClick()
        assertEquals(Screen.AccountEditor("a2"), opened)
    }

    @Test
    fun `creates a credit card`() {
        var saved: AccountInput? = null
        show { AccountEditor(null, FormState(), { _, input -> saved = input }, {}, {}) }
        screen.onNodeWithText("Nombre").performTextInput("Visa")
        screen.onNodeWithText("Tarjeta de crédito").performClick()
        screen.onNodeWithText("Día de corte (opcional)").performScrollTo().performTextInput("15")
        picture("cuenta-nueva")
        screen.onNodeWithText("Guardar").performClick()
        screen.onNodeWithText("Escribe los dos días, el de corte y el de pago, o ninguno.").assertIsDisplayed()
        screen.onNodeWithText("Día de pago (opcional)").performScrollTo().performTextInput("30")
        screen.onNodeWithText("Guardar").performClick()
        assertEquals(AccountInput("Visa", AccountType.Card, 0, null, 15, 30), saved)
    }
}
