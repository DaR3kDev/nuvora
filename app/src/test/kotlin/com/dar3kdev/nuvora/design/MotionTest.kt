package com.dar3kdev.nuvora.design

import android.animation.ValueAnimator
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.dar3kdev.nuvora.feature.shared.NuvoraTheme
import com.dar3kdev.nuvora.startFrames
import java.io.File
import java.time.Duration
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** With the clock of the phone going on, which the other tests stop. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w393dp-h400dp-xhdpi", application = android.app.Application::class)
class MotionTest {
    private val place = mutableFloatStateOf(0f)
    private val scrolled = mutableFloatStateOf(0f)
    private val opening = mutableIntStateOf(0)
    private val rabbit = Walker(spotOf(0, 393f))
    private val activity = Robolectric.buildActivity(ComponentActivity::class.java)

    @Before
    fun paceTheFrames() {
        startFrames()
    }

    private fun start() {
        activity.setup().get().setContent {
            NuvoraTheme {
                key(opening.intValue) {
                    World(rabbit, Modifier.fillMaxWidth().height(300.dp), place::floatValue, scrolled::floatValue)
                }
            }
        }
        pass(100)
    }

    private fun pass(ms: Long) = repeat((ms / 16).toInt()) { shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(16)) }

    private fun picture(name: String) = activity.get().window.decorView.let { view ->
        val image = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
        view.draw(Canvas(image))
        File("build/screens/$name.png").outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
        image
    }

    @Test
    fun `the land is alive while it is seen, and only for who wants it`() {
        start()
        val before = picture("camino-00")
        pass(700)
        assertTrue("Nothing moved", !before.sameAs(picture("camino-01")))

        val next = spotOf(1, 393f)
        rabbit.go(next)
        for (frame in 2..12) {
            place.floatValue = ((frame - 1) / 5f).coerceAtMost(1f)
            pass(160)
            picture("camino-%02d".format(frame))
        }
        pass(1_500)
        assertEquals(next, rabbit.x, 1f)

        // Out of sight it rests, and goes on when it is seen again.
        scrolled.floatValue = 5_000f
        pass(100)
        rabbit.go(next + 100)
        pass(1_000)
        assertEquals(next, rabbit.x, 1f)
        scrolled.floatValue = 0f
        pass(3_000)
        assertEquals(next + 100, rabbit.x, 1f)

        speedOfAnimations(0f)
        try {
            opening.intValue++
            pass(100)
            rabbit.go(next)
            pass(1_000)
            assertEquals(next + 100, rabbit.x, 1f)
        } finally {
            speedOfAnimations(1f)
        }
    }

    private fun speedOfAnimations(speed: Float) {
        ValueAnimator::class.java.getMethod("setDurationScale", Float::class.java).invoke(null, speed)
    }
}
