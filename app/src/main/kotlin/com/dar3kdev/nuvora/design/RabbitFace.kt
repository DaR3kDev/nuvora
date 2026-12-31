package com.dar3kdev.nuvora.design

import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin

/** What the rabbit feels about what it says. `left` and `right` are how its ears fall, in degrees. */
enum class Mood(internal val left: Float, internal val right: Float) {
    Hello(-8f, 8f), Party(-17f, 17f), Waiting(-6f, 56f), Asleep(-62f, 62f),
}

private const val CHEER = 1.1f
private val ink = Color(0xFF221620)

/** The rabbit from the front. It breathes and blinks, and is glad when it is touched. Only a drawing. */
@Composable
fun RabbitFace(mood: Mood, size: Dp = 56.dp) {
    val light = LocalAmbience.current
    val touch = LocalHapticFeedback.current
    val clock = rememberClock()
    var cheered by remember { mutableFloatStateOf(-CHEER) }
    Spacer(
        Modifier.size(size).clip(CircleShape)
            .pointerInput(Unit) {
                detectTapGestures {
                    touch.performHapticFeedback(HapticFeedbackType.ContextClick)
                    cheered = clock.floatValue
                }
            }
            .drawBehind {
                drawRect(Brush.verticalGradient(listOf(light.sky, light.horizon)))
                val unit = this.size.width / 256
                withTransform({ scale(unit, unit, Offset.Zero) }) {
                    shape("M0 200 Q60 178 128 200 T256 184 V256 H0 Z", light.ground)
                    val time = clock.floatValue
                    // From 0 to 1 while it lasts.
                    val cheer = ((time - cheered) / CHEER).takeIf { it in 0f..1f && time > 0 }
                    if (mood == Mood.Party) confetti(time)
                    face(if (cheer != null) Mood.Party else mood, time, cheer ?: 0f)
                }
            },
    )
}

private fun DrawScope.confetti(time: Float) {
    val colors = listOf(Color(0xFFFFDD66), Color(0xFF6FE0B8), Color(0xFFFF9AA8), Color.White)
    for (index in 0 until 9) {
        val fall = (time * (26 + index % 4 * 7) + index * 61) % 290 - 20
        at(18f + index * 27, fall, turn = time * 90 + index * 40) { box(-6f, -6f, 12f, 12f, if (index % 3 == 0) 6f else 2f, colors[index % 4]) }
    }
}

private fun DrawScope.face(mood: Mood, time: Float, cheer: Float) {
    val dark = Color(0xFF8C6248)
    val coat = Color(0xFFA97B5C)
    val asleep = mood == Mood.Asleep
    val breath = sin(time * if (asleep) 1.4f else 2.2f)
    // Two small jumps, each one lower.
    val up = abs(sin(cheer * PI.toFloat() * 2)) * 26 * (1 - cheer)
    at(0f, breath * 1.6f - up) {
        shape("M60 262 Q60 206 110 206 H146 Q196 206 196 262 V290 H60 Z", dark)
        shape("M96 262 Q96 218 128 218 Q160 218 160 262 V290 H96 Z", Color(0xFFFFF1DF))
        withTransform({ rotate(sin(time * 0.6f) * 2 + sin(cheer * 25) * 4 * (1 - cheer), Offset(128f, 200f)) }) {
            val twitch = flick(time, 4.3f, 1.2f) * 5
            for ((x, turn) in listOf(97f to mood.left + twitch, 159f to mood.right - flick(time, 5.9f, 3f) * 5)) {
                at(x, 118f, turn = turn) {
                    shape("M-23 0 Q-31 -60 -9 -94 Q0 -106 9 -94 Q31 -60 23 0 Z", dark)
                    shape("M-11 0 Q-16 -50 -5 -74 Q0 -83 5 -74 Q16 -50 11 0 Z", Color(0xFFE99A93))
                }
            }
            oval(128f, 152f, 66f, 57f, coat)
            oval(128f, 176f, 35f, 27f, Color(0xFFE8CDB2))
            for (x in listOf(82f, 174f)) oval(x, 166f, 11f, 7.5f, Color(0xFFD98F7F))
            eyes(mood, closed = blinks(time))
            shape("M119 160 H137 Q137 170 128 170 Q119 170 119 160 Z", ink)
            when (mood) {
                Mood.Hello -> line("M112 177 Q120 186 128 178 Q136 186 144 177 M128 170 V178", ink, 4f)
                Mood.Party -> {
                    shape("M108 175 Q128 182 148 175 Q145 196 128 196 Q111 196 108 175 Z", Color(0xFF5A1A2C))
                    oval(128f, 190f, 9f, 4.5f, Color(0xFFE9707A))
                }
                Mood.Waiting -> line("M117 185 Q128 177 139 185", ink, 4f)
                Mood.Asleep -> line("M122 180 Q128 184 134 180", ink, 4f)
            }
        }
    }
}

private fun DrawScope.eyes(mood: Mood, closed: Boolean) {
    for (x in listOf(98f, 158f)) {
        at(x, 145f) {
            when {
                mood == Mood.Party -> line("M-13 4 Q0 -13 13 4", ink, 6f)
                mood == Mood.Asleep || closed -> line("M-12 0 Q0 9 12 0", ink, 5f)
                else -> {
                    drawCircle(ink, 10f, Offset.Zero)
                    drawCircle(Color.White, 3.2f, Offset(3f, -4f))
                }
            }
        }
    }
    if (mood == Mood.Waiting) line("M82 125 Q91 117 104 119 M174 125 Q165 117 152 119", Color(0xFF8C6248), 5f)
}
