package com.dar3kdev.nuvora

import android.view.Choreographer
import androidx.compose.runtime.MonotonicFrameClock
import androidx.compose.ui.platform.AndroidUiDispatcher
import java.time.Duration
import kotlin.coroutines.ContinuationInterceptor
import org.robolectric.shadows.ShadowChoreographer

private fun Any.put(field: String, value: Any) = javaClass.getDeclaredField(field).apply { isAccessible = true }.set(this, value)

/**
 * The frames of the phone, one after another, for the tests in which things move. The clock of Compose
 * is only one for all the tests: it would keep waiting for a frame of the previous one, and everything
 * would look still.
 */
fun startFrames() {
    ShadowChoreographer.setPaused(true)
    ShadowChoreographer.setFrameDelay(Duration.ofMillis(16))
    val context = AndroidUiDispatcher.Main
    val frames = Choreographer.getInstance()
    context[ContinuationInterceptor]!!.run {
        put("choreographer", frames)
        put("scheduledFrameDispatch", false)
        put("scheduledTrampolineDispatch", false)
    }
    context[MonotonicFrameClock]!!.put("choreographer", frames)
}
