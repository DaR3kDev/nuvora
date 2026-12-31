package com.dar3kdev.nuvora.design

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.lerp
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.pow
import kotlin.math.sin

// What is over the land: the sky, the sun, the moon and the stars, and the shadow that they leave.

/** How high the sun gets, from the bottom of the landscape. Over it there is what is written. */
private const val HIGHEST = 116f

/** Where it comes out and hides: behind the hills. */
private const val LOWEST = 28f

/** At night the light is less, and so are the shadows. */
private const val MOON_SHADOW = 0.5f

/** It comes out quickly and then stays high. Where something is in its way across the sky, as a part of its width and up from the bottom. */
private fun wayAt(part: Float) = 0.1f + 0.8f * part to LOWEST + (HIGHEST - LOWEST) * sin(PI.toFloat() * part.coerceIn(0f, 1f)).coerceAtLeast(0f).pow(0.6f)

/** What the sun or the moon leave behind everything that stands on the land. */
internal class Shadow(
    /** From -1 to 1, to which side it falls. */
    val lean: Float,
    val strength: Float,
)

internal fun DayClock.shadow(): Shadow {
    val isDay = sun in 0f..1f
    val part = (if (isDay) sun else moon).coerceIn(0f, 1f)
    // Without light, at both ends, there is none.
    val light = (sin(PI.toFloat() * part) * 4).coerceIn(0f, 1f)
    return Shadow((0.5f - part) * 2, 0.3f * light * if (isDay) 1f else MOON_SHADOW)
}

/** From 0 to 1, how much the light comes from the right. */
internal fun DayClock.fromRight(): Float = between((if (sun in 0f..1f) sun else moon).coerceIn(0f, 1f), 0.44f, 0.6f)

/** On the ground, long when the light is low. `width` is the one of what stands there. */
internal fun DrawScope.cast(shadow: Shadow, x: Float, y: Float, width: Float) {
    if (shadow.strength <= 0f) return
    val long = abs(shadow.lean)
    oval(x + shadow.lean * width * 0.9f, y, width * (0.45f + 0.7f * long), 2.6f, Color(0xFF14122B), shadow.strength)
}

/** The sky, with what shines in it, low so that it stays away from the text. `zoom` is how much larger the land is. */
@Composable
internal fun Sky(light: Ambience, day: DayClock, zoom: Float = 1f, shines: Boolean = true) {
    // At one moment of each twilight they jump: when the text goes from dark to clear. Then they take a while.
    val before = remember { booleanArrayOf(light.hasLightInk) }
    val speed: AnimationSpec<Color> = if (light.hasLightInk == before[0]) snap() else tween(900)
    val sky = animateColorAsState(light.sky, speed)
    val horizon = animateColorAsState(light.horizon, speed)
    SideEffect { before[0] = light.hasLightInk }
    Canvas(Modifier.fillMaxSize()) {
        drawRect(Brush.verticalGradient(listOf(sky.value, horizon.value), endY = size.height - 40 * density * zoom))
        stars(light.night, zoom)
        if (!shines) return@Canvas
        sun(light, day.sun, zoom)
        moon(light, day.moon, zoom)
    }
}

/** They come out one by one as it gets dark. */
private fun DrawScope.stars(night: Float, zoom: Float) {
    if (night <= 0) return
    val count = (size.width / (9 * density)).toInt()
    val low = size.height - 146 * density * zoom
    for (index in 0 until count) {
        val out = ((night - chance(index, 5) * 0.7f) / 0.3f).coerceIn(0f, 1f)
        if (out == 0f) continue
        // Next to an amount, one would look like another of its dots: only over it and under it.
        val y = if (index % 2 == 0) chance(index, 2) * 46 * density else low + chance(index, 2) * 56 * density
        drawCircle(
            Color.White, (0.5f + chance(index, 3) * 0.8f) * density, Offset(chance(index, 1) * size.width, y),
            alpha = out * (0.25f + chance(index, 4) * 0.5f),
        )
    }
}

private val LOW_SUN = Color(0xFFFF9E57)

private fun DrawScope.sun(light: Ambience, part: Float, zoom: Float) {
    if (part !in 0f..1f) return
    val (x, up) = wayAt(part)
    val center = Offset(x * size.width, size.height - up * density * zoom)
    val unit = density * zoom
    // Low, it is larger and redder, and it paints the sky around it.
    val low = 1 - between(up, LOWEST, HIGHEST)
    val color = lerp(light.sun, LOW_SUN, low * 0.6f)
    val glow = (44 + 46 * low) * unit
    drawCircle(Brush.radialGradient(listOf(color.copy(alpha = 0.55f), color.copy(alpha = 0f)), center, glow), glow, center)
    drawCircle(color, (32 + 3 * low) * unit, center, alpha = 0.28f)
    drawCircle(color, (21 + 4 * low) * unit, center)
}

private fun DrawScope.moon(light: Ambience, part: Float, zoom: Float) {
    if (part !in 0f..1f) return
    val (x, up) = wayAt(part)
    val unit = density * zoom
    val center = Offset(x * size.width, size.height - up * unit)
    val color = Moment.Night.light.sun
    // The clear sky of the twilight hides it.
    val seen = (light.night * 1.6f).coerceAtMost(1f)
    drawCircle(color, 34 * unit, center, alpha = 0.16f * seen)
    drawCircle(color, 20 * unit, center, alpha = seen)
    for ((dx, dy, radius) in craters) drawCircle(light.horizon, radius * unit, center + Offset(dx * unit, dy * unit), alpha = seen * 0.2f)
}

private val craters = listOf(Triple(-7f, -5f, 4.5f), Triple(6f, 5f, 3.2f), Triple(3f, -11f, 2.2f))

/** A few that shine more now and then. */
internal fun DrawScope.twinkles(stage: Stage, night: Float) {
    if (night < 0.6f) return
    for (index in 0 until 5) {
        val shine = maxOf(0f, sin(stage.time * (0.5f + chance(index, 21) * 0.6f) + index * 1.9f) - 0.4f) * (night - 0.6f) * 4
        if (shine <= 0) continue
        val x = stage.from + chance(index, 22) * (stage.to - stage.from)
        at(x, -96 - chance(index, 23) * 42, 0.7f + chance(index, 24) * 0.5f) {
            drawLine(Color.White, Offset(-3.4f, 0f), Offset(3.4f, 0f), 0.7f, alpha = shine.coerceAtMost(1f))
            drawLine(Color.White, Offset(0f, -3.4f), Offset(0f, 3.4f), 0.7f, alpha = shine.coerceAtMost(1f))
        }
    }
}
