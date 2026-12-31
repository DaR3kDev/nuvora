package com.dar3kdev.nuvora.design

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.withTransform
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.sign
import kotlin.math.sin

/** How the rabbit is in one frame, seen from its side. */
internal class RabbitPose(
    val time: Float,
    /** From 0 to 1, how much of the jump is done. */
    val air: Float = 0f,
    val height: Float = 15f,
    val sitting: Boolean = true,
    /** 1 to the right and -1 to the left. */
    val facing: Float = 1f,
    val eyesClosed: Boolean = false,
)

/**
 * The rabbit that goes along the trail. It is told where to go, and gets there in hops: longer ones
 * the farther it is.
 */
class Walker(start: Float) {
    var x by mutableFloatStateOf(start)
        private set
    var facing = 1f
        private set
    private var goal = start
    private var from = start
    private var reach = 0f
    private var height = 0f
    private var jumps = 0

    /** From 0 to 1, also while it gathers itself and lands. Without a hop, nothing. */
    private var part: Float? = null

    val isMoving: Boolean get() = part != null || jumps > 0 || abs(goal - x) > NEAR

    fun go(to: Float) {
        goal = to
    }

    /** At once, for who does not want to see it move. */
    fun put(at: Float) {
        goal = at
        x = at
        part = null
    }

    /** Where it is, `times` in a row. */
    fun jump(times: Int = 1) {
        jumps = maxOf(jumps, times)
    }

    /** One that is under the finger jumps. Farther, it goes to see what is there. */
    fun touch(at: Float) = if (abs(at - x) < TOUCH) jump() else go(at)

    fun step(seconds: Float) {
        val now = part ?: if (isMoving) start() else return
        val next = now + seconds / HOP
        x = from + reach * airOf(next)
        part = next.takeIf { it < 1f }
    }

    private fun start(): Float {
        val left = goal - x
        from = x
        if (abs(left) > NEAR) {
            reach = left / ceil(abs(left) / LONGEST).coerceIn(1f, 3f)
            facing = sign(left)
            height = (12 + abs(reach) * 0.14f).coerceAtMost(30f)
        } else {
            jumps--
            reach = 0f
            height = 26f
        }
        return 0f
    }

    internal fun pose(time: Float, eyesClosed: Boolean) =
        RabbitPose(time, part?.let(::airOf) ?: 0f, height, part == null, facing, eyesClosed)

    private companion object {
        const val HOP = 0.4f
        const val LONGEST = 34f
        const val NEAR = 1f
        const val TOUCH = 34f
        fun airOf(part: Float) = ((part - 0.2f) / 0.7f).coerceIn(0f, 1f)
    }
}

private const val HOP_SECONDS = 0.62f
private const val HOP_REACH = 27f
private const val REST = 4f

/** Goes by in hops, and stops halfway to listen. It is sitting when the drawing appears. */
internal fun DrawScope.passingRabbit(stage: Stage, y: Float, light: (Color) -> Color = { it }) {
    val start = stage.from - 30
    val hops = ceil((stage.to + 30 - start) / HOP_REACH)
    val before = Math.round(hops * 0.5f) * HOP_SECONDS
    val at = (stage.time + before) % (hops * HOP_SECONDS + REST + 3)
    val sitting = at >= before && at < before + REST
    val count = minOf((if (at < before) at else maxOf(at - REST, before)) / HOP_SECONDS, hops)
    val hop = floor(count)
    // It gathers itself on the ground, and then jumps.
    val air = if (sitting) 0f else ((count - hop - 0.28f) / 0.62f).coerceIn(0f, 1f)
    rabbit(start + (hop + air) * HOP_REACH, y, RabbitPose(stage.time, air, sitting = sitting), light = light)
}

/** `light` is what the hour does to its colors. */
internal fun DrawScope.rabbit(x: Float, y: Float, pose: RabbitPose, size: Float = 1f, light: (Color) -> Color = { it }) = at(x, y, size) {
    val air = pose.air
    val up = 4 * air * (1 - air)
    val dark = light(Color(0xFF8C6248))
    val coat = light(Color(0xFFA97B5C))
    val muzzle = light(Color(0xFFE8CDB2))
    val eye = Color(0xFF221620)
    oval(1f, 0.5f, 18 * (1 - up * 0.25f), 3f, Color(0xFF16352F), 0.35f * (1 - up * 0.5f))
    // Nose up when it takes off, and down to land on its front legs.
    val turn = if (air > 0 && air < 1) sin((air - 0.5f) * PI.toFloat()) * 17 * minOf(up * 3, 1f) else 0f
    val breath = if (pose.sitting) sin(pose.time * 3.2f) * 0.018f else 0f
    withTransform({
        translate(0f, -up * pose.height)
        scale(pose.facing, 1f, Offset.Zero)
        rotate(turn, Offset.Zero)
        scale(1 + up * 0.08f, 1 - up * 0.05f + breath, Offset.Zero)
    }) {
        val twitch = if (pose.sitting) flick(pose.time, 3.7f, 0.6f) * 2.5f else 0f
        // Now and then it lifts its nose to smell.
        val sniff = if (pose.sitting) between(pose.time % 9, 5f, 5.5f) * (1 - between(pose.time % 9, 7f, 7.6f)) else 0f
        drawCircle(light(Color(0xFFFFF6E8)), 4.2f, Offset(-15f, -11f))
        line(dark, 4f) {
            moveTo(8f, -8f)
            lineTo(9 + up * 8, -1.5f - up * 2)
        }
        shape("M-15 -8 Q-14 -20 -2 -20 Q8 -20 13 -13 Q13 -4 5 -3 H-9 Q-15 -3 -15 -8 Z", coat)
        drawCircle(dark, 6.5f, Offset(-7f, -8.5f))
        // The back legs push, and come forward to land.
        val push = sin(minOf(air * 1.6f, 1f) * PI.toFloat()) * up
        line(dark, 4.6f) {
            moveTo(-7f, -7f)
            lineTo(-9 - push * 7, -3 + push * 2)
            lineTo(-1 - push * 19, -1.5f + push * 2)
        }
        withTransform({ rotate(-9 * sniff, Offset(8f, -14f)) }) {
            // The air takes the ears back.
            line(dark, 4.6f) {
                moveTo(10f, -24f)
                quadraticTo(8 - up * 5, -31f, 7 - up * 11 + twitch, -38 + up * 9)
                moveTo(13f, -24f)
                quadraticTo(13 - up * 5, -31f, 14 - up * 12 - twitch * 0.5f, -38 + up * 8)
            }
            oval(13f, -19f, 7.5f, 6.6f, coat)
            oval(17.5f, -16.8f, 3.4f, 2.8f, muzzle)
            if (pose.eyesClosed || blinks(pose.time)) line("M13 -20.4 Q14.6 -19.4 16.2 -20.4", eye, 1.1f)
            else drawCircle(eye, 1.3f, Offset(14.6f, -20.6f))
            drawCircle(eye, 1f, Offset(20.4f, -18f))
        }
    }
}

/** For a moment every few seconds, and sometimes twice. */
internal fun blinks(time: Float): Boolean {
    val at = time % 4.6f
    return at in 2.1f..2.24f || (time % 13.8f > 9.2f && at in 2.38f..2.5f)
}
