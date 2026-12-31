package com.dar3kdev.nuvora.feature

import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.dar3kdev.nuvora.design.DayClock
import com.dar3kdev.nuvora.design.DaySchedule
import com.dar3kdev.nuvora.design.UnderSky
import com.dar3kdev.nuvora.feature.session.ArrivalScreen
import com.dar3kdev.nuvora.feature.shared.NuvoraTheme
import com.dar3kdev.nuvora.startFrames
import java.io.File
import java.time.Duration
import org.junit.Assert.assertFalse
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** With the clock of the phone going on: the time goes by until now, and the rabbit arrives. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w393dp-h851dp-xhdpi", application = android.app.Application::class)
class ArrivalMotionTest {
    private val activity = Robolectric.buildActivity(ComponentActivity::class.java)

    private fun pass(ms: Long) = repeat((ms / 16).toInt()) { shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(16)) }

    private fun picture(name: String) = activity.get().window.decorView.let { view ->
        val image = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
        view.draw(Canvas(image))
        File("build/screens").mkdirs()
        File("build/screens/$name.png").outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
        image
    }

    @Test
    fun `the time of the landscape gets to now`() {
        startFrames()
        val now = DayClock(DaySchedule(), 18 * 60f)
        activity.setup().get().setContent {
            NuvoraTheme { UnderSky(now, isDark = false) { ArrivalScreen(isFirst = true, {}, {}, {}) } }
        }
        pass(300)
        val before = picture("viaje-1")
        for (step in 2..4) {
            pass(900)
            picture("viaje-$step")
        }
        pass(1_500)
        assertFalse("The light did not change", before.getPixel(4, 200) == picture("viaje-5").getPixel(4, 200))
        // The minutes that follow are seen too.
        now.minute = 21 * 60f
        pass(3_000)
        picture("viaje-6")
    }
}
