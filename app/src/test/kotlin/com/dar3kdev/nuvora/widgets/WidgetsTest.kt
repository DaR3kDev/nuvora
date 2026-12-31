package com.dar3kdev.nuvora.widgets

import android.app.Application
import android.appwidget.AppWidgetHostView
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import android.view.View
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.glance.appwidget.ExperimentalGlanceRemoteViewsApi
import androidx.glance.appwidget.GlanceRemoteViews
import com.dar3kdev.nuvora.design.Accent
import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountType
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.CategoryTotal
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.DebtKind
import com.dar3kdev.nuvora.domain.Frequency
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.PartKind
import com.dar3kdev.nuvora.domain.PartStatus
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.Recurring
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.domain.SalaryPlan
import com.dar3kdev.nuvora.domain.Summary
import com.dar3kdev.nuvora.domain.Unassigned
import com.dar3kdev.nuvora.domain.rules.amounts
import java.io.File
import java.time.LocalDateTime
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = Application::class)
class WidgetsTest {
    private val writer = WidgetWriter(LocalDateTime.of(2026, 12, 28, 10, 5), amounts(hidden = false))
    private val month = Month("2026-12")
    private val rent = Recurring(
        "r", MovementType.Expense, 900_000, "2027-01-05", "Arriendo", "a", "", "c", "Vivienda", "", Frequency.Monthly, true,
    )
    private val ana = Debt("a", DebtKind.Owe, "Ana", 50_000, null, "2026-12-01", "2026-12-20", "", 20_000, emptyList())
    private val visa = Account("v", "Visa", AccountType.Card, -10, 0, 0, false, paymentDay = 2)
    private val summary = Summary(
        1_000_000, 250_000, 1, 0, 150_000, listOf(CategoryTotal("m", "Mercado", "", 120_000), CategoryTotal("t", "Transporte", "", 30_000)),
    )
    private val pockets = listOf(
        Pocket("p1", "Viaje", 50_000, PocketStatus.Active, "a", "", goalAmount = 200_000),
        Pocket("p2", "Emergencias", 200_000, PocketStatus.Paused, "a", ""),
        Pocket("p3", "Vieja", 0, PocketStatus.Archived, "a", "", goalAmount = 10),
    )

    @Test
    fun `lists what has to be paid by date, and marks what is late`() {
        val content = writer.payments(
            listOf(rent, rent.copy(active = false), rent.copy(type = MovementType.Income)),
            listOf(ana, ana.copy(id = "b", kind = DebtKind.Lent), ana.copy(id = "c", paid = 50_000)),
            listOf(visa, visa.copy(id = "w", balance = 0)),
        )
        assertEquals(
            listOf(
                Triple("Ana", "Venció el domingo 20 de diciembre", true),
                Triple("Visa", "Sábado 2 de enero", false),
                Triple("Arriendo", "Martes 5 de enero", false),
            ),
            content.lines.map { Triple(it.name, it.hint, it.warns) },
        )
        assertTrue("30.000" in content.lines[0].detail)
        // A card that is paid today is still in the list.
        val today = writer.payments(emptyList(), emptyList(), listOf(visa.copy(paymentDay = 28)))
        assertEquals("Lunes 28 de diciembre", today.lines.single().hint)
        assertEquals("No tienes pagos con fecha", writer.payments(emptyList(), emptyList(), emptyList()).note)
    }

    @Test
    fun `says what is left of a budget, and compares what is free only if something is kept`() {
        val (market, transport) = writer.expenses(summary, listOf(Budget("m", "Mercado", 100_000, 120_000)), month).lines
        assertTrue(market.warns)
        assertNull(transport.part)
        assertEquals(0.75f, writer.balance(summary, pockets).share?.part)
        assertNull(writer.balance(summary.copy(reserved = 0), pockets).share)
        assertEquals("Al 28 de diciembre, 10:05", writer.balance(summary, pockets).note)
    }

    @Test
    fun `shows the pockets that count, and few enough to fit`() {
        assertEquals(listOf("Emergencias", "Viaje"), writer.balance(summary, pockets).lines.map { it.name })
        assertEquals(listOf("Viaje" to "25 %"), writer.goals(pockets).lines.map { it.name to it.detail.replace('\u00A0', ' ') })
        assertEquals(listOf("Emergencias"), writer.favorites(pockets, setOf("p2", "p3")).lines.map { it.name })
        val many = List(9) { pockets[0].copy(id = "$it") }
        assertEquals(6 to "Ver 4 más", writer.balance(summary, many).lines.run { size to last().name })
    }

    @Test
    fun `hides every amount when the app does`() {
        val covered = WidgetWriter(LocalDateTime.of(2026, 12, 28, 10, 5), amounts(hidden = true))
        val all = listOf(
            covered.balance(summary, pockets), covered.goals(pockets), covered.payments(listOf(rent), listOf(ana), listOf(visa)),
            covered.expenses(summary, listOf(Budget("m", "Mercado", 100_000, 120_000)), month),
        )
        for (one in all) assertFalse("$one", Regex("\\$.?\\d").containsMatchIn("$one"))
    }

    @OptIn(ExperimentalGlanceRemoteViewsApi::class)
    @Test
    fun `is drawn by the phone`() = runBlocking {
        val salary = SalaryMonth(
            SalaryPlan(null, emptyList()), 3_800_000,
            listOf(
                PartStatus("p1", "Casa", PartKind.Spend, 2_280_000, 2_400_000, 0, emptyList()),
                PartStatus("p2", "Ahorro", PartKind.Save, 760_000, 380_000, 0, emptyList()),
            ),
            Unassigned(0, 0, emptyList()),
        )
        draw("widget-libre", 300, 200) { Content(writer.balance(summary, pockets), Accent.Violet) }
        draw("widget-salario", 300, 200) { Content(writer.salary(salary, month), Accent.Violet) }
        draw("widget-vacio", 300, 130) { Content(turnedOff(Topic.Payments), Accent.Violet) }
        draw("widget-anotar", 180, 140) { Actions(Accent.Violet) }
    }

    @OptIn(ExperimentalGlanceRemoteViewsApi::class)
    private suspend fun draw(name: String, width: Int, height: Int, content: @androidx.compose.runtime.Composable () -> Unit) {
        val context = RuntimeEnvironment.getApplication()
        val views = GlanceRemoteViews().compose(context, DpSize(width.dp, height.dp), content = content).remoteViews
        // A list is only filled inside what the first screen of a phone uses.
        val parent = AppWidgetHostView(context)
        val view = views.apply(context, parent)
        parent.addView(view)
        val scale = context.resources.displayMetrics.density
        val (w, h) = (width * scale).toInt() to (height * scale).toInt()
        parent.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
        parent.layout(0, 0, w, h)
        shadowOf(Looper.getMainLooper()).idle()
        val image = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        parent.draw(Canvas(image))
        val file = File("build/screens/$name.png").apply { parentFile?.mkdirs() }
        file.outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
        assertTrue(file.length() > 500)
    }
}
