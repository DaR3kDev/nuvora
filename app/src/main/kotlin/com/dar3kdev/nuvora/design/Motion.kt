package com.dar3kdev.nuvora.design

import android.animation.ValueAnimator
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.withInfiniteAnimationFrameMillis
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.FloatState
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import kotlinx.coroutines.flow.first

/** Settles with hardly any bounce. The one of everything that answers to a finger. */
fun <T> settle() = spring<T>(dampingRatio = 0.72f, stiffness = Spring.StiffnessMedium)

/** What moves slowly does not need every frame, and each one uses battery. */
private const val CALM_FRAME = 30L

/**
 * Calls `onFrame` with the seconds since it is on screen and the ones since the last call. It never
 * does for who turned the animations of the phone off. With `true` it calls again in the next frame.
 */
@Composable
internal fun EachFrame(isSeen: () -> Boolean = { true }, onFrame: (time: Float, passed: Float) -> Boolean) {
    LaunchedEffect(Unit) {
        if (!ValueAnimator.areAnimatorsEnabled()) return@LaunchedEffect
        val start = withInfiniteAnimationFrameMillis { it }
        var last = start
        var isLively = false
        while (true) {
            // Out of sight it does not even ask for frames.
            if (!isSeen()) {
                snapshotFlow(isSeen).first { it }
                last = withInfiniteAnimationFrameMillis { it }
            }
            withInfiniteAnimationFrameMillis { now ->
                if (isLively || now - last >= CALM_FRAME) {
                    // After a pause it goes on from where it was.
                    isLively = onFrame((now - start) / 1000f, ((now - last) / 1000f).coerceAtMost(0.05f))
                    last = now
                }
            }
        }
    }
}

/** Seconds since it is on screen, still for who turned the animations off. */
@Composable
internal fun rememberClock(): FloatState {
    val clock = remember { mutableFloatStateOf(0f) }
    EachFrame { time, _ ->
        clock.floatValue = time
        false
    }
    return clock
}

/** Gives way under the finger. */
@Composable
fun Modifier.yields(touches: InteractionSource, to: Float = 0.96f): Modifier {
    val pressed by touches.collectIsPressedAsState()
    val size = animateFloatAsState(if (pressed) to else 1f, settle())
    return graphicsLayer {
        scaleX = size.value
        scaleY = size.value
    }
}
