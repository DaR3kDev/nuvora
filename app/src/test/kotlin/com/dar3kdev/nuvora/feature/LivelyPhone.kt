package com.dar3kdev.nuvora.feature

import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import androidx.activity.ComponentActivity
import com.dar3kdev.nuvora.startFrames
import java.time.Duration
import org.junit.Before
import org.robolectric.Robolectric
import org.robolectric.Shadows.shadowOf

/**
 * A phone whose clock goes on, with a finger. The other tests stop it.
 */
abstract class LivelyPhone {
    protected val activity = Robolectric.buildActivity(ComponentActivity::class.java)
    private val view: View get() = activity.get().window.decorView
    protected val image by lazy { Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888) }

    protected fun pass(ms: Long) = repeat((ms / 16).toInt()) {
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(16))
        if (it % 6 == 0) view.draw(Canvas(image))
    }

    protected fun drag(fromX: Float, fromY: Float, toX: Float, toY: Float) {
        val down = SystemClock.uptimeMillis()
        fun send(action: Int, x: Float, y: Float) {
            MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, y, 0).let(view::dispatchTouchEvent)
            pass(16)
        }
        send(MotionEvent.ACTION_DOWN, fromX * view.width, fromY * view.height)
        for (step in 1..8) send(
            MotionEvent.ACTION_MOVE,
            (fromX + (toX - fromX) * step / 8) * view.width, (fromY + (toY - fromY) * step / 8) * view.height,
        )
        send(MotionEvent.ACTION_UP, toX * view.width, toY * view.height)
        pass(900)
    }

    @Before
    fun paceTheFrames() {
        startFrames()
    }
}
