package com.dar3kdev.nuvora.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import java.time.LocalTime
import kotlinx.coroutines.delay

// The time of the landscapes. It knows nothing about colors nor drawings.

enum class Moment { Dawn, Day, Sunset, Night }

private const val HOUR = 60
private const val WHOLE_DAY = 24 * HOUR

/** When each part of the day starts, in minutes since midnight. */
@Immutable
data class DaySchedule(
    val dawn: Int = 5 * HOUR,
    val day: Int = 7 * HOUR,
    val sunset: Int = 17 * HOUR,
    val night: Int = 19 * HOUR,
) {
    init {
        require(dawn in 0 until day && day < sunset && sunset < night && night < WHOLE_DAY) { "In order, and in one day" }
    }

    fun momentAt(minute: Float): Moment = when (val now = minute.mod(WHOLE_DAY.toFloat())) {
        in dawn.toFloat()..<day.toFloat() -> Moment.Dawn
        in day.toFloat()..<sunset.toFloat() -> Moment.Day
        in sunset.toFloat()..<night.toFloat() -> Moment.Sunset
        else -> Moment.Night
    }

    /** From 0 to 1, how much of its part of the day is gone. */
    fun partAt(minute: Float): Float {
        val (from, to) = when (momentAt(minute)) {
            Moment.Dawn -> dawn to day
            Moment.Day -> day to sunset
            Moment.Sunset -> sunset to night
            Moment.Night -> night to dawn + WHOLE_DAY
        }
        return (minute - from).mod(WHOLE_DAY.toFloat()) / (to - from)
    }

    /** From 0, where the sun comes out, to 1, where it hides. Under the land it is out of them. */
    fun sunAt(minute: Float): Float = (minute.mod(WHOLE_DAY.toFloat()) - dawn) / (night - dawn)

    /** The same way for the moon, which takes its place. */
    fun moonAt(minute: Float): Float = (minute - night).mod(WHOLE_DAY.toFloat()) / (WHOLE_DAY - night + dawn)
}

/** The hour of the landscapes. Whoever draws reads it while it draws, so nothing is composed again. */
@Stable
class DayClock(val schedule: DaySchedule, minute: Float) {
    var minute by mutableFloatStateOf(minute)

    val sun: Float get() = schedule.sunAt(minute)
    val moon: Float get() = schedule.moonAt(minute)
}

val LocalDayClock = staticCompositionLocalOf { DayClock(DaySchedule(), 13f * HOUR) }

private fun minuteNow() = LocalTime.now().let { it.hour * HOUR + it.minute }.toFloat()

/** The one of the phone, minute by minute. It rests while the app is not on screen. */
@Composable
fun rememberDayClock(schedule: DaySchedule = DaySchedule()): DayClock {
    val clock = remember(schedule) { DayClock(schedule, minuteNow()) }
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    LaunchedEffect(clock, lifecycle) {
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            while (true) {
                clock.minute = minuteNow()
                delay(60_000L - System.currentTimeMillis() % 60_000)
            }
        }
    }
    return clock
}
