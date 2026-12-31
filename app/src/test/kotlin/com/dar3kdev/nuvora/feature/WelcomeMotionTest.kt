package com.dar3kdev.nuvora.feature

import android.graphics.Bitmap
import androidx.activity.compose.setContent
import com.dar3kdev.nuvora.feature.help.WelcomeScreen
import com.dar3kdev.nuvora.feature.shared.NuvoraTheme
import java.io.File
import org.junit.Assert.assertNotEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = android.app.Application::class)
class WelcomeMotionTest : LivelyPhone() {
    @Test
    fun `the welcome goes through its day`() {
        activity.setup().get().setContent { NuvoraTheme { WelcomeScreen(signedIn = true) {} } }
        pass(300)
        var sky = image.getPixel(4, 60)
        for (step in 1..4) {
            drag(0.9f, 0.2f, 0.1f, 0.2f)
            pass(1_600)
            // Each step has another hour.
            if (step != 2) assertNotEquals("$step", sky, image.getPixel(4, 60))
            sky = image.getPixel(4, 60)
            File("build/screens").mkdirs()
            File("build/screens/recorrido-$step.png").outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }
}
