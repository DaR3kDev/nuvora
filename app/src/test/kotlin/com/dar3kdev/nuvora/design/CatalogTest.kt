package com.dar3kdev.nuvora.design

import android.graphics.Bitmap
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotSelected
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.feature.shared.NuvoraTheme
import java.io.File
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The pieces that the screens are made of, all together in `build/screens/catalogo-*.png`. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w393dp-h1100dp-xhdpi", application = android.app.Application::class)
class CatalogTest {
    @get:Rule val screen = createComposeRule()

    private fun show(name: String, content: @Composable () -> Unit) {
        screen.setContent {
            NuvoraTheme {
                Surface(color = MaterialTheme.colorScheme.background) {
                    Column(Modifier.padding(16.dp), Arrangement.spacedBy(14.dp)) { content() }
                }
            }
        }
        val file = File("build/screens/catalogo-$name.png").apply { parentFile?.mkdirs() }
        val image = screen.onRoot().captureToImage().asAndroidBitmap()
        file.outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test
    fun `draws every light`() = show("luces") {
        for ((place, hour) in listOf(6f, 11f, 17.7f, 22f).withIndex()) {
            UnderSky(DayClock(DaySchedule(), hour * 60), isDark = false) {
                World(Walker(spotOf(place, 361f)), Modifier.fillMaxWidth().height(230.dp), { place.toFloat() })
            }
        }
    }

    @Test
    fun `draws the day from beginning to end`() = show("dia") {
        for (hours in listOf(5.3f, 6f, 6.6f, 9f, 12f, 15f, 17.4f, 18f, 18.6f, 19.5f, 0f, 4f).chunked(2)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                for (hour in hours) UnderSky(DayClock(DaySchedule(), hour * 60), isDark = false) {
                    World(Walker(spotOf(1, 176f)), Modifier.weight(1f).height(160.dp), { 1f })
                }
            }
        }
    }

    @Test
    fun `draws the rabbit`() = show("conejo") {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { for (mood in Mood.entries) RabbitFace(mood, 84.dp) }
        // One hop, from the left to the right.
        Canvas(Modifier.fillMaxWidth().height(90.dp)) {
            at(30.dp.toPx(), size.height - 8.dp.toPx(), density) {
                for (step in 0..5) rabbit(step * 58f, 0f, RabbitPose(0f, step / 5f, 26f, step == 0 || step == 5), 1.2f)
            }
        }
        for (light in Moment.entries) {
            CompositionLocalProvider(LocalAmbience provides light.light) { Horizon("Deudas", Modifier.fillMaxWidth().height(96.dp)) }
        }
    }

    @Test
    fun `chooses in its pieces`() {
        show("piezas") {
            var kind by remember { mutableStateOf("Gasto") }
            Segments(listOf("Gasto", "Ingreso", "Transferir"), kind, { it }) { kind = it }
            Choices("Fecha") {
                Choice("Hoy", selected = true) {}
                Choice("Ayer", selected = false) {}
            }
            MainButton("Guardar", enabled = true) {}
            MainButton("Guardando…", enabled = false) {}
            SecondButton("Ahora no") {}
            CardBox {
                MoneyRow("Mercado", "$ 45.000", detail = "Hoy", icon = Icons.Home)
                SwitchRow("Recordarme", on = true) {}
            }
            RabbitCard(Mood.Party, "Llevas 5 días anotando", "Hoy ya está. Nos vemos mañana") { Stops(5, 7) }
            Bar(0.6f, MaterialTheme.colorScheme.primary)
            Loading()
            Folded("Más opciones", "Lo que menos se usa") { Quiet("Aquí está") }
        }
        screen.onNodeWithText("Gasto").assertIsSelected()
        screen.onNodeWithText("Ingreso").performClick().assertIsSelected()
        screen.onNodeWithText("Gasto").assertIsNotSelected()
        screen.onNodeWithText("Más opciones").performClick()
        screen.onNodeWithText("Aquí está").assertIsDisplayed()
    }
}
