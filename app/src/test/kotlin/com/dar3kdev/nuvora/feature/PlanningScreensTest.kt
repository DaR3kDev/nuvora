package com.dar3kdev.nuvora.feature

import android.graphics.Bitmap
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import com.dar3kdev.nuvora.Book
import com.dar3kdev.nuvora.design.FormState
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.CategoryTotal
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.DebtPayment
import com.dar3kdev.nuvora.domain.Found
import com.dar3kdev.nuvora.domain.Frequency
import com.dar3kdev.nuvora.domain.History
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.PartKind
import com.dar3kdev.nuvora.domain.PartStatus
import com.dar3kdev.nuvora.domain.Recurring
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.domain.SalaryPart
import com.dar3kdev.nuvora.domain.SalaryPlan
import com.dar3kdev.nuvora.domain.SearchQuery
import com.dar3kdev.nuvora.domain.SpentIn
import com.dar3kdev.nuvora.domain.Summary
import com.dar3kdev.nuvora.domain.Transaction
import com.dar3kdev.nuvora.domain.Unassigned
import com.dar3kdev.nuvora.domain.nameOf
import com.dar3kdev.nuvora.feature.budgets.BudgetEditor
import com.dar3kdev.nuvora.feature.budgets.BudgetsScreen
import com.dar3kdev.nuvora.feature.categories.CategoryEditor
import com.dar3kdev.nuvora.feature.debts.DebtScreen
import com.dar3kdev.nuvora.feature.debts.DebtsScreen
import com.dar3kdev.nuvora.feature.debts.PaymentEditor
import com.dar3kdev.nuvora.feature.help.HelpScreen
import com.dar3kdev.nuvora.feature.movements.SearchScreen
import com.dar3kdev.nuvora.feature.recurring.RecurringScreen
import com.dar3kdev.nuvora.feature.reports.CompareScreen
import com.dar3kdev.nuvora.feature.reports.MonthSummaryScreen
import com.dar3kdev.nuvora.feature.salary.SalaryEditor
import com.dar3kdev.nuvora.feature.salary.SalaryScreen
import com.dar3kdev.nuvora.feature.shared.Asked
import com.dar3kdev.nuvora.feature.shared.NuvoraTheme
import com.dar3kdev.nuvora.navigation.Kind
import com.dar3kdev.nuvora.navigation.Screen
import java.io.File
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The screens that help to plan. Each one leaves its picture in `build/screens`. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = android.app.Application::class)
class PlanningScreensTest {
    @get:Rule val screen = createComposeRule()

    private val today = "${LocalDate.now()}"
    private val month = Month.of(LocalDate.now(), 1)
    private val accounts = listOf(Account("a1", "Efectivo", AccountType.Cash, 185_000, 0, 0, false))
    private val categories = listOf(
        Category("c0", "Mercado", MovementType.Expense, "cart"),
        Category("c1", "Transporte", MovementType.Expense, "transport"),
        Category("s", "Salario", MovementType.Income, "work"),
    )
    private val taxi = Transaction("t2", MovementType.Expense, 12_000, today, "Taxi", "a1", "Efectivo", "c1", "Transporte", "transport")
    private val summary = Summary(185_000, 0, 1, 3_800_000, 1_065_000, listOf(CategoryTotal("c0", "Mercado", "cart", 1_065_000)))
    private val book = Book(month, summary, listOf(taxi), emptyList(), categories, accounts, emptyList())
    private val budgets = listOf(Budget("c0", "Mercado", 400_000, 285_000), Budget("c1", "Transporte", 100_000, 150_000))
    private val laura = Debt(
        "d1", DebtKind.Owe, "Laura", 500_000, "a1", "2026-12-01", "2026-12-20", "Para el arriendo", 200_000,
        listOf(DebtPayment("p1", 200_000, "a1", "2026-12-15")),
    )
    private val plan = SalaryPlan(null, listOf(SalaryPart("p1", "Casa", 60.0, PartKind.Spend, listOf("c0"), null)))
    private val salary = SalaryMonth(
        plan, 3_800_000,
        listOf(
            PartStatus("p1", "Casa", PartKind.Spend, 2_280_000, 285_000, 0, listOf(SpentIn("c0", "Mercado", 285_000))),
            PartStatus("p2", "Ahorro", PartKind.Save, 760_000, 760_000, 760_000, emptyList()),
        ),
        Unassigned(12_000, 0, listOf(SpentIn("c1", "Transporte", 12_000))),
    )
    private val history = History(
        (0..5).map { History.Totals(month.shift(it - 5), 3_000_000L + it * 100_000, 700_000L + it * 150_000) },
        listOf(
            History.Spending("c0", "Mercado", listOf(200_000, 250_000, 300_000, 320_000, 400_000, 285_000)),
            History.Spending("c1", "Transporte", listOf(0, 0, 0, 90_000, 0, 150_000)),
        ),
    )

    private var opened: Screen? = null
    private var written: String? = null
    private val open: (Screen) -> Unit = { opened = it }

    private fun show(content: @Composable () -> Unit) = screen.setContent {
        NuvoraTheme { Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background, content = content) }
    }

    private fun picture(name: String) {
        val file = File("build/screens/$name.png").apply { parentFile?.mkdirs() }
        val image = screen.onRoot().captureToImage().asAndroidBitmap()
        file.outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test
    fun `finds movements`() {
        var last: SearchQuery? = null
        show {
            SearchScreen({ last = it; Asked(Found(listOf(taxi), 1, 0, 12_000, emptyList())) }, open, {})
        }
        screen.onNodeWithText("Mercado, taxi, 25.000").performTextInput("taxi")
        screen.waitUntil(5_000) { last?.text == "taxi" }
        screen.onNodeWithText("1 movimiento, salieron $\u00A012.000").assertIsDisplayed()
        picture("buscar")
        screen.onNodeWithText("Taxi").performClick()
        assertEquals(Screen.Movement(Kind.Expense, "t2"), opened)
    }

    @Test
    fun `what was found stays while the next search is on its way`() {
        show {
            SearchScreen({ if (it.text == "taxi") Asked(Found(listOf(taxi), 1, 0, 12_000, emptyList())) else Asked(null) }, open, {})
        }
        val field = screen.onNodeWithText("Mercado, taxi, 25.000")
        field.performTextInput("taxi")
        screen.waitUntil(5_000) { screen.onAllNodesWithText("Taxi").fetchSemanticsNodes().isNotEmpty() }
        screen.onNode(hasSetTextAction() and hasText("taxi")).performTextInput("s")
        screen.mainClock.advanceTimeBy(1_000)
        screen.onNodeWithText("Taxi").assertExists()
    }

    @Test
    fun `gives a new category the icon of its name`() {
        show { CategoryEditor(null, plan.parts, FormState(), { _, input -> written = "${input.name}, ${input.icon}" }, {}, {}) }
        screen.onNodeWithText("Nombre").performTextInput("Gimnasio")
        picture("categoria")
        screen.onNodeWithText("Guardar").performClick()
        assertEquals("Gimnasio, gym", written)
    }

    @Test
    fun `shows the budgets`() {
        show { BudgetsScreen(month, Asked(budgets), {}, open, {}) }
        picture("presupuestos")
        screen.onNodeWithText("Te pasaste por $\u00A050.000").performClick()
        assertEquals(Screen.BudgetEditor("c1"), opened)
    }

    @Test
    fun `suggests a budget with what is usually spent`() {
        show { BudgetEditor(null, budgets.drop(1), book, history, FormState(), { id, limit -> written = "$limit en $id" }, {}, open, {}) }
        screen.onNodeWithText("Mercado").performClick()
        screen.onNodeWithText("En los últimos meses gastaste cerca de $\u00A0335.000 al mes").assertIsDisplayed()
        screen.onNodeWithText("Tope cada mes").performTextInput("400000")
        screen.onNodeWithText("Guardar").performClick()
        assertEquals("400000 en c0", written)
    }

    @Test
    fun `shows a debt and takes a payment`() {
        show { DebtScreen(laura, accounts, open, {}) }
        picture("deuda")
        screen.onNodeWithText("Registrar abono").performClick()
        assertEquals(Screen.Payment("d1"), opened)
    }

    @Test
    fun `does not pay more than what is owed`() {
        var saved = false
        show { PaymentEditor(laura, null, accounts, FormState(), { _, _, _ -> saved = true }, { _, _ -> }, {}) }
        screen.onNodeWithText("Valor del abono").performTextInput("400000")
        screen.onNodeWithText("Guardar").performClick()
        screen.onNodeWithText("Solo quedan $\u00A0300.000 por pagar.").assertIsDisplayed()
        assertFalse(saved)
    }

    @Test
    fun `lists the debts`() {
        show { DebtsScreen(listOf(laura, laura.copy(id = "d2", person = "Pedro", paid = 500_000)), open, {}) }
        picture("deudas")
        screen.onNodeWithText("Laura").performClick()
        assertEquals(Screen.Debt("d1"), opened)
    }

    @Test
    fun `lists what repeats`() {
        val rent = Recurring(
            "r1", MovementType.Expense, 780_000, "2027-01-05", "Arriendo", "a1", "Efectivo", "c0", "Vivienda", "rent",
            Frequency.Monthly, true,
        )
        show { RecurringScreen(listOf(rent, rent.copy(id = "r2", note = "Gimnasio", active = false)), open, {}) }
        picture("se-repiten")
        screen.onNodeWithText("Arriendo").performClick()
        assertEquals(Screen.RecurringEditor("r1"), opened)
    }

    @Test
    fun `shares the salary out`() {
        show { SalaryScreen(month, Asked(salary), {}, open, {}) }
        picture("salario")
        screen.onNodeWithText("Transporte").performScrollTo().performClick()
        assertEquals(Screen.CategoryEditor("c1"), opened)
    }

    @Test
    fun `starts a plan from a template`() {
        show { SalaryEditor(null, 3_800_000, categories.take(2), emptyList(), FormState(), { plan -> written = plan.parts.joinToString { it.name } }, {}, {}) }
        screen.onNodeWithText("Necesidades").performScrollTo().performClick()
        picture("reparto")
        screen.onNodeWithText("Guardar").performClick()
        assertEquals("Necesidades, Deseos, Ahorro y deudas", written)
    }

    @Test
    fun `compares the months`() {
        show { CompareScreen(history, {}) }
        picture("comparar")
        screen.onNodeWithContentDescription("${month.shift(-1).title}, $\u00A01.300.000").performClick()
        screen.onNodeWithText("Qué cambió frente a ${nameOf(month.shift(-2))}").assertIsDisplayed()
    }

    @Test
    fun `tells how the month went`() {
        show { MonthSummaryScreen(month, Asked(summary), Asked(summary.copy(expense = 900_000)), Asked(budgets), {}, open, {}) }
        screen.onNodeWithText("De cada 100 pesos que entraron, te quedaron 71.").assertIsDisplayed()
        screen.onNodeWithText("Cumpliste 1 de 2 presupuestos.").assertIsDisplayed()
        picture("resumen")
    }

    @Test
    fun `explains the app`() {
        show { HelpScreen({}) }
        picture("ayuda")
    }
}
