package com.dar3kdev.nuvora.design

import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.PathParser
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

// The pieces of the landscapes. Each one is drawn around the point where it is placed.

/** Seconds, and the part of the canvas in sight, from side to side. */
internal class Stage(val time: Float, val from: Float, val to: Float)

/** Read once: the ones that move are drawn in every frame. */
private val shapes = HashMap<String, Path>()
private fun read(data: String) = shapes.getOrPut(data) { PathParser().parsePathString(data).toPath() }

internal fun DrawScope.shape(data: String, color: Color) = drawPath(read(data), color)

internal fun DrawScope.shape(data: String, color: Color, x: Float, y: Float) = at(x, y) { shape(data, color) }

private fun strokeOf(width: Float) = Stroke(width, cap = StrokeCap.Round, join = StrokeJoin.Round)

internal fun DrawScope.line(data: String, color: Color, width: Float) = drawPath(read(data), color, style = strokeOf(width))

/** One that changes from one frame to the next. */
internal fun DrawScope.line(color: Color, width: Float, draw: Path.() -> Unit) =
    drawPath(Path().apply(draw), color, style = strokeOf(width))

internal fun DrawScope.oval(x: Float, y: Float, rx: Float, ry: Float, color: Color, alpha: Float = 1f) =
    drawOval(color, Offset(x - rx, y - ry), Size(rx * 2, ry * 2), alpha)

internal fun DrawScope.box(x: Float, y: Float, width: Float, height: Float, radius: Float, color: Color) =
    drawRoundRect(color, Offset(x, y), Size(width, height), CornerRadius(radius))

private fun DrawScope.polygon(color: Color, vararg points: Float) = drawPath(
    Path().apply {
        moveTo(points[0], points[1])
        for (index in 2 until points.size step 2) lineTo(points[index], points[index + 1])
        close()
    },
    color,
)

internal fun DrawScope.at(x: Float, y: Float, size: Float = 1f, turn: Float = 0f, draw: DrawScope.() -> Unit) =
    withTransform({
        translate(x, y)
        rotate(turn, Offset.Zero)
        scale(size, size, Offset.Zero)
    }, draw)

/** A mountain with the light on its left side. */
internal fun DrawScope.peak(
    x: Float, y: Float, left: Float, right: Float, lit: Color, shade: Color, snow: Pair<Color, Color>? = null,
    base: Float = 190f,
) {
    val h = base - y
    polygon(lit, x, y, x - left, base, x + right, base)
    polygon(
        shade, x, y, x - left * 0.06f, y + h * 0.2f, x + right * 0.1f, y + h * 0.42f,
        x - left * 0.04f, y + h * 0.62f, x + right * 0.14f, base, x + right, base,
    )
    if (snow == null) return
    polygon(
        snow.first, x, y, x - left * 0.3f, y + h * 0.3f, x - left * 0.16f, y + h * 0.25f,
        x - left * 0.08f, y + h * 0.36f, x + right * 0.06f, y + h * 0.26f,
    )
    polygon(
        snow.second, x, y, x - left * 0.05f, y + h * 0.18f, x + right * 0.05f, y + h * 0.31f,
        x + right * 0.15f, y + h * 0.23f, x + right * 0.27f, y + h * 0.27f,
    )
}

/** Goes with the wind, the big ones faster, and comes back in by the other side. */
internal fun DrawScope.cloud(stage: Stage, x: Float, y: Float, size: Float, color: Color) {
    val start = stage.from - 60 * size
    val span = stage.to + 90 * size - start
    val along = (x - start + stage.time * (4 + 7 * size)) % span
    at(start + along, y + sin(stage.time * 0.5f + x) * 1.5f, size) {
        box(-58f, -14f, 116f, 20f, 10f, color)
        drawCircle(color, 17f, Offset(-24f, -16f))
        drawCircle(color, 24f, Offset(6f, -24f))
        drawCircle(color, 14f, Offset(32f, -13f))
        box(-86f, 2f, 92f, 9f, 4.5f, color)
    }
}

/** The wind moves it, now more and now less. */
internal fun DrawScope.pine(stage: Stage, x: Float, y: Float, size: Float, lit: Color, shade: Color) {
    // The wind gets to each one at its own time.
    val t = stage.time - x / 90
    val gust = 0.9f + sin(t * 0.45f) * 0.7f
    at(x, y, size, (sin(t * 1.3f) + sin(t * 2.9f) * 0.35f) * gust) {
        box(-3f, -12f, 6f, 14f, 0f, shade)
        shape("M0 -86 L15 -56 H9 L22 -32 H13 L28 -8 H-28 L-13 -32 H-22 L-9 -56 H-15 Z", lit)
        shape("M0 -86 L15 -56 H9 L22 -32 H13 L28 -8 H4 L8 -30 L-1 -34 L5 -56 Z", shade)
    }
}

internal fun DrawScope.signpost(x: Float, y: Float, size: Float, light: (Color) -> Color = { it }) = at(x, y, size) {
    box(-4f, -66f, 8f, 68f, 3f, light(Color(0xFF6B4630)))
    shape("M-26 -66 H22 L36 -52 L22 -38 H-26 Z", light(Color(0xFF8B62F0)))
}

private val FLAME = Color(0xFFFFD27A)

/** Hangs from the signpost, and is lit as it gets dark. */
internal fun DrawScope.lantern(time: Float, x: Float, y: Float, size: Float, night: Float) = at(x, y, size) {
    if (night > 0) {
        val breath = 0.9f + sin(time * 2.3f + x) * 0.1f
        drawCircle(FLAME, 34f * breath, Offset(-15f, -26f), alpha = 0.16f * night)
        drawCircle(FLAME, 19f * breath, Offset(-15f, -26f), alpha = 0.26f * night)
    }
    line("M-15 -38 V-33", Color(0xFF4A3140), 1.6f)
    box(-20f, -33f, 10f, 13f, 3f, Color(0xFF4A3140))
    box(-18f, -31f, 6f, 9f, 2f, lerp(Color(0xFFBFAFA6), FLAME, night))
}

/** Water between the hills: it has the color of the sky, and the light moves over it. */
internal fun DrawScope.lake(stage: Stage, x: Float, y: Float, reach: Float, light: Ambience) {
    oval(x, y, reach, 5.6f, light.pineShade, 0.35f)
    oval(x, y + 0.8f, reach - 2, 4.8f, lerp(light.horizon, light.sky, 0.55f))
    for (index in 0 until 4) {
        val move = sin(stage.time * (0.5f + index * 0.13f) + index * 2)
        val from = x + (index - 1.5f) * reach * 0.36f + move * 5
        val half = 5 + 3 * sin(stage.time * 0.7f + index)
        drawLine(light.sun, Offset(from - half, y - 1.5f + index % 2 * 3), Offset(from + half, y - 1.5f + index % 2 * 3), 0.9f, StrokeCap.Round, alpha = 0.6f - 0.35f * light.night)
    }
}

internal fun DrawScope.grass(time: Float, x: Float, y: Float, size: Float, color: Color) = at(x, y, size, sin(time * 1.4f - x / 60) * 5) {
    line("M-3 0 Q-4 -5 -6 -7 M0 0 V-10 M3 0 Q4 -5 6 -8", color, 1.7f)
}

/** `open` goes from 0, closed, to 1. */
internal fun DrawScope.flower(time: Float, x: Float, y: Float, size: Float, open: Float, stem: Color, petal: Color) =
    at(x, y, size, sin(time * 1.2f - x / 60) * 6) {
        line("M0 0 V-9", stem, 1.4f)
        val away = 0.8f + 1.7f * open
        for ((dx, dy) in sides) drawCircle(petal, 1.7f, Offset(dx * away, -11 + dy * away))
        if (open > 0.3f) drawCircle(Color(0xFFF2B84B), 1.3f, Offset(0f, -11f), alpha = open)
    }

private val sides = listOf(-1f to 0f, 1f to 0f, 0f to -1f, 0f to 1f)

/** Planted at the top, with the wind on it. */
internal fun DrawScope.flag(time: Float, pole: Color = Color(0xFFF6F0FF)) {
    line("M0 0 V-92", pole, 4f)
    cloth(1f, time * 5.5f, Color(0xFF6334DB))
    cloth(31f, time * 5.5f, Color(0xFF8B62F0))
}

/** From one point to its end. The wave grows as it gets away from the pole. */
private fun DrawScope.cloth(start: Float, turn: Float, color: Color) {
    fun wave(x: Float, late: Float) = sin(turn - x * 0.12f - late) * (0.6f + x * 0.085f)
    val steps = (0..8).map { start + (60 - start) * it / 8 }
    drawPath(
        Path().apply {
            moveTo(start, -90 + wave(start, 0f))
            for (x in steps) lineTo(x, -90 + wave(x, 0f))
            lineTo(51f, -73 + wave(51f, 0.2f))
            for (x in steps.reversed()) lineTo(x, -57 + wave(x, 0.4f))
            close()
        },
        color,
    )
}

/** Where each one flies in the flock, its size and how fast it beats its wings. */
private class Bird(val dx: Float, val dy: Float, val size: Float, val pace: Float)

private val birds = listOf(Bird(24f, 0f, 1f, 13f), Bird(-10f, 13f, 0.82f, 14.5f), Bird(50f, 16f, 0.74f, 15.5f))

/** Crosses the sky from side to side, and after a while it comes by again. */
internal fun DrawScope.flock(stage: Stage, y: Float, color: Color) {
    val span = stage.to - stage.from + 120
    // A third of the time there are none. The first ones do not take long.
    val along = (stage.time * 34 + 20) % (span * 1.5f)
    if (along >= span) return
    at(stage.from - 80 + along, y + sin(along / 60) * 7 - along / span * 22, 1f, cos(along / 60) * 3 - 3) {
        for (one in birds) bird(one, stage.time, color)
    }
}

/** Beats its wings a few times, and then glides with them open. */
private fun DrawScope.bird(bird: Bird, t: Float, color: Color) {
    val beating = (sin(t * 1.15f + bird.dx) * 3 + 1.4f).coerceIn(0f, 1f)
    val turn = t * bird.pace + bird.dx
    // The tip follows the rest of the wing a little later.
    val wing = 0.7f + (sin(turn) - 0.7f) * beating
    val tip = 0.35f + (sin(turn - 0.9f) - 0.35f) * beating
    // Each beat lifts the body.
    val x = bird.dx + sin(t * 0.8f + bird.dy) * 3
    val y = bird.dy + sin(t * 0.6f + bird.dx) * 3 - cos(turn) * 1.6f * beating
    val size = bird.size
    val reach = (12.5f - abs(tip) * 2.5f) * size
    val wingY = y - (2.5f + 7 * wing) * size
    val tipY = y + (1 - 8.5f * tip) * size
    line(color, 2.6f * size) {
        moveTo(x - reach, tipY)
        quadraticTo(x - 6 * size, wingY, x, y)
        quadraticTo(x + 6 * size, wingY, x + reach, tipY)
    }
}

/** From 0 to 1 between two moments, without jerks. */
fun between(at: Float, from: Float, to: Float): Float {
    val part = ((at - from) / (to - from)).coerceIn(0f, 1f)
    return part * part * (3 - 2 * part)
}

/** A quick shake now and then. */
internal fun flick(time: Float, every: Float, late: Float): Float {
    val at = (time + late) % every
    return if (at < 0.45f) sin(at / 0.45f * PI.toFloat() * 3) else 0f
}

/** Grazes, and every so often lifts its head to listen. */
internal fun DrawScope.deer(stage: Stage, x: Float, y: Float, size: Float, light: (Color) -> Color = { it }) = at(x, y, size) {
    val time = stage.time
    val turn = time % 12
    val down = between(turn, 2.6f, 4.2f) * (1 - between(turn, 9f, 10.3f))
    val bite = sin(time * 5) * 0.035f * down
    val angle = -1.15f + down * 2.15f + bite
    val neck = 31 + down * 9
    val head = Offset(17 + neck * cos(angle), -49 + neck * sin(angle))
    val coat = light(Color(0xFFC27A4E))
    val dark = light(Color(0xFFA9653F))
    oval(0f, 1f, 32f, 4f, Color(0xFF1D1740), 0.3f)
    line("M-15 -40 L-19 -20 L-15 0 M12 -40 L11 -20 L9 0", light(Color(0xFF8A4F35)), 4.5f)
    val wag = flick(time, 4.3f, 1f)
    line(light(Color(0xFFFFF1DF)), 6f) {
        moveTo(-26f, -50f)
        lineTo(-32 - abs(wag) * 2, -44 - wag * 5)
    }
    line(coat, 11f) {
        moveTo(14f, -46f)
        lineTo(head.x, head.y)
    }
    shape("M-28 -45 Q-28 -57 -15 -56 Q2 -52 15 -57 Q27 -55 24 -42 Q20 -32 6 -34 Q-10 -31 -20 -32 Q-28 -36 -28 -45 Z", coat)
    shape("M20 -36 Q14 -32 6 -34 Q-8 -31 -17 -32 Q0 -40 20 -36 Z", light(Color(0xFFE9B98F)))
    line("M-21 -40 L-26 -21 L-23 0 M18 -40 L18 -20 L17 0", dark, 5f)
    for ((spotX, spotY) in listOf(-12f to -49f, -4f to -46f, 4f to -49f)) drawCircle(light(Color(0xFFF3D2B0)), 1.6f, Offset(spotX, spotY))
    at(head.x, head.y, 1f, 6 + down * 52 + bite * 60) {
        line("M-1 -7 Q-7 -18 -2 -30 M-4 -17 L-12 -24 M2 -7 Q0 -18 8 -27 M2 -17 L-1 -24", light(Color(0xFFB5835A)), 2.2f)
        val twitch = flick(time, 3.1f, 0.4f) * 3
        line(dark, 4.5f) {
            moveTo(-4f, -5f)
            lineTo(-13 + twitch, -9 - twitch)
            moveTo(-1f, -7f)
            lineTo(-8 - twitch * 0.6f, -14f)
        }
        shape("M-6 -4 Q-3 -9 4 -7 L15 -1 Q18 2 14 5 L3 6 Q-6 6 -6 -4 Z", coat)
        shape("M9 5.6 L14 5 Q18 2 15 -1 L11 -3 Z", light(Color(0xFFE9B98F)))
        drawCircle(Color(0xFF2A1A22), 1.7f, Offset(16f, 1.4f))
        drawCircle(Color(0xFF2A1A22), 1.5f, Offset(4f, -2.6f))
    }
}
