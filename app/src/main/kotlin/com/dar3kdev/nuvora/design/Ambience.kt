package com.dar3kdev.nuvora.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.luminance

// The colors of the landscapes at each hour.

private val dawnLight = Ambience(
    sky = Color(0xFFF6CFC9), horizon = Color(0xFFFFF0D8), ink = Color(0xFF2A1B2E),
    sun = Color(0xFFFFF6DC), cloud = Color(0xFFFFF7F0),
    peak = Color(0xFFC7A6C9), peakShade = Color(0xFFAF8CB8), snow = Color(0xFFFFFBF6), snowShade = Color(0xFFF0D6DC),
    hill = Color(0xFF8CB39A), ground = Color(0xFF5E9482), trail = Color(0xFFFBE6C4),
    pine = Color(0xFF4F8A78), pineShade = Color(0xFF3C7064), spark = Color(0xFFFFFFFF), veil = Color(0x14B4507A),
)

/** Between the day and the other two. Without it, the blue and the pink would meet in grey. */
private val goldenLight = Ambience(
    sky = Color(0xFFF5DDB4), horizon = Color(0xFFFFE9C4), ink = Color(0xFF2A1B2E),
    sun = Color(0xFFFFF1C4), cloud = Color(0xFFFFF6E6),
    peak = Color(0xFFB9BFBE), peakShade = Color(0xFF9AA6AD), snow = Color(0xFFFFFAF0), snowShade = Color(0xFFEBDCD0),
    hill = Color(0xFF94AE86), ground = Color(0xFF6B8F6E), trail = Color(0xFFF9E3BB),
    pine = Color(0xFF56805F), pineShade = Color(0xFF43694F), spark = Color(0xFFFFF6D8), veil = Color(0x1AC07A3A),
)

private val dayLight = Ambience(
    sky = Color(0xFFA9DCE3), horizon = Color(0xFFE6F5EC), ink = Color(0xFF12202A),
    sun = Color(0xFFFFEDB0), cloud = Color.White,
    peak = Color(0xFF93C9C4), peakShade = Color(0xFF75B2B1), snow = Color(0xFFFBFFFD), snowShade = Color(0xFFCFE8E3),
    hill = Color(0xFF6DAE9B), ground = Color(0xFF4C9080), trail = Color(0xFFF3E3BE),
    pine = Color(0xFF3F8578), pineShade = Color(0xFF2F6B63), spark = Color.White, veil = Color.Transparent,
)

private val sunsetLight = Ambience(
    sky = Color(0xFFF2B5C4), horizon = Color(0xFFFFE0BF), ink = Color(0xFF2B1538),
    sun = Color(0xFFFFF4D6), cloud = Color(0xFFFFE6E4),
    peak = Color(0xFFB58AC8), peakShade = Color(0xFF9A6FB6), snow = Color(0xFFFFF3EE), snowShade = Color(0xFFECCBDD),
    hill = Color(0xFF8A63B0), ground = Color(0xFF5D4390), trail = Color(0xFFF6D3B4),
    pine = Color(0xFF55397F), pineShade = Color(0xFF412A68), spark = Color(0xFFFFF0C9), veil = Color(0x2E7A2E7E),
)

private val nightLight = Ambience(
    sky = Color(0xFF1B1A45), horizon = Color(0xFF4A4386), ink = Color.White,
    sun = Color(0xFFFFF1CF), cloud = Color(0xFF45407F),
    peak = Color(0xFF5A55A0), peakShade = Color(0xFF433E85), snow = Color(0xFFD6D3F5), snowShade = Color(0xFFA5A1D6),
    hill = Color(0xFF2F4A73), ground = Color(0xFF203655), trail = Color(0xFF9A93C4),
    pine = Color(0xFF24406A), pineShade = Color(0xFF1A3053), spark = Color(0xFFFFE9A0), veil = Color(0x59181647),
    night = 1f,
)

/** The light of each part of the day, when it is most itself. */
val Moment.light: Ambience
    get() = when (this) {
        Moment.Dawn -> dawnLight
        Moment.Day -> dayLight
        Moment.Sunset -> sunsetLight
        Moment.Night -> nightLight
    }

/** The day and the night keep theirs. The other two go from one to the other, through gold and their own. */
fun DaySchedule.lightAt(minute: Float): Ambience = when (momentAt(minute)) {
    Moment.Day -> dayLight
    Moment.Night -> nightLight
    Moment.Dawn -> twilight(dawnLight, 1 - partAt(minute))
    Moment.Sunset -> twilight(sunsetLight, partAt(minute))
}

/** From the day, at 0, to the night, at 1. In the morning it goes the other way. */
private fun twilight(own: Ambience, part: Float) = when {
    part < 0.25f -> dayLight.towards(goldenLight, part * 4)
    part < 0.5f -> goldenLight.towards(own, part * 4 - 1)
    else -> own.towards(nightLight, part * 2 - 1)
}

/** What a text needs to be read. */
private const val READABLE = 4.5f

internal fun contrast(text: Color, over: Color): Float {
    val (one, other) = listOf(text.compositeOver(over), over).map { it.luminance() + 0.05f }
    return maxOf(one, other) / minOf(one, other)
}

/** The colors of a landscape. What is written over its sky uses `ink`. */
@Immutable
class Ambience(
    val sky: Color, val horizon: Color, val ink: Color,
    val sun: Color, val cloud: Color,
    val peak: Color, val peakShade: Color, val snow: Color, val snowShade: Color,
    val hill: Color, val ground: Color, val trail: Color,
    val pine: Color, val pineShade: Color,
    /** What floats in the air: seeds by day and fireflies at night. */
    val spark: Color,
    /** What the light leaves over the animals, so they belong to the place. */
    val veil: Color,
    /** From 0 to 1, how much of the night there is. */
    val night: Float = 0f,
) {
    private fun canRead(text: Color) = minOf(contrast(text, sky), contrast(text, horizon)) >= READABLE

    /** For what says less, while it can be read. */
    val quietInk: Color = ink.copy(alpha = 0.8f).let { if (canRead(it)) it else ink }
    val hasLightInk: Boolean get() = ink.red > 0.5f

    fun over(color: Color): Color = lerp(color, veil.copy(alpha = 1f), veil.alpha).copy(alpha = color.alpha)

    fun towards(next: Ambience, part: Float): Ambience {
        if (part <= 0f) return this
        if (part >= 1f) return next
        fun mix(color: (Ambience) -> Color) = lerp(color(this), color(next), part)
        val sky = mix(Ambience::sky)
        val horizon = mix(Ambience::horizon)
        // Halfway between a dark text and a clear one, nobody could read it.
        val ink = listOf(ink, next.ink).maxBy { minOf(contrast(it, sky), contrast(it, horizon)) }
        return Ambience(
            sky.readableUnder(ink), horizon.readableUnder(ink), ink, mix(Ambience::sun), mix(Ambience::cloud),
            mix(Ambience::peak), mix(Ambience::peakShade), mix(Ambience::snow), mix(Ambience::snowShade),
            mix(Ambience::hill), mix(Ambience::ground), mix(Ambience::trail), mix(Ambience::pine), mix(Ambience::pineShade),
            mix(Ambience::spark), mix(Ambience::veil), night + (next.night - night) * part,
        )
    }

    /** The same hour, for who has a dark theme: a clear sky would dazzle. */
    fun dimmed(): Ambience {
        if (night == 1f) return this
        val much = 0.26f * (1 - night)
        fun dim(color: Color) = lerp(color, SHADE, much).copy(alpha = color.alpha)
        return Ambience(
            dim(sky).readableUnder(ink), dim(horizon).readableUnder(ink), ink, dim(sun), dim(cloud),
            dim(peak), dim(peakShade), dim(snow), dim(snowShade), dim(hill), dim(ground), dim(trail),
            dim(pine), dim(pineShade), dim(spark), veil, night,
        )
    }

    private companion object {
        val SHADE = Color(0xFF17163A)
    }
}

/** This color, or the closest one over which `ink` can be read. */
private fun Color.readableUnder(ink: Color): Color {
    val away = if (ink.luminance() > 0.5f) Color.Black else Color.White
    return (0..25).asSequence().map { lerp(this, away, it / 25f) }.first { contrast(ink, it) >= READABLE }
}

val LocalAmbience = staticCompositionLocalOf { dayLight }

/** Everything inside has the light of `clock`. Between two twilights, the colors stay and nothing is composed again. */
@Composable
fun UnderSky(clock: DayClock, isDark: Boolean, content: @Composable () -> Unit) {
    val light by remember(clock) { derivedStateOf { clock.schedule.lightAt(clock.minute) } }
    val shown = remember(light, isDark) { if (isDark) light.dimmed() else light }
    CompositionLocalProvider(LocalDayClock provides clock, LocalAmbience provides shown, content = content)
}
