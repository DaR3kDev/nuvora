package com.dar3kdev.nuvora.design

import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

private const val DAY = 24 * 60

class DayCycleTest {
    private val schedule = DaySchedule()

    @Test
    fun `each hour has its part of the day`() {
        val hours = listOf(0, 4, 5, 6, 7, 16, 17, 18, 19, 23)
        assertEquals(
            listOf(Moment.Night, Moment.Night, Moment.Dawn, Moment.Dawn, Moment.Day, Moment.Day, Moment.Sunset, Moment.Sunset, Moment.Night, Moment.Night),
            hours.map { schedule.momentAt(it * 60f) },
        )
        // Also before midnight, where the welcome can begin.
        assertEquals(Moment.Night, schedule.momentAt(-30f))
    }

    @Test
    fun `its hours can be others, in order`() {
        val early = DaySchedule(dawn = 4 * 60, day = 6 * 60, sunset = 16 * 60, night = 18 * 60)
        assertEquals(Moment.Day, early.momentAt(6 * 60f))
        assertEquals(Moment.Night, early.momentAt(18 * 60f))
        assertThrows(IllegalArgumentException::class.java) { DaySchedule(dawn = 8 * 60) }
    }

    @Test
    fun `the sun crosses the sky by day, and the moon by night`() {
        for (minute in 0 until DAY) {
            val clock = DayClock(schedule, minute.toFloat())
            val isDay = minute in schedule.dawn until schedule.night
            assertEquals("$minute", isDay, clock.sun in 0f..<1f)
            assertEquals("$minute", !isDay, clock.moon in 0f..<1f)
        }
        assertEquals(0.5f, schedule.sunAt(12 * 60f), 0.001f)
        assertEquals(0.5f, schedule.moonAt(0f), 0.001f)
        // Away from the light: to the right in the morning and to the left in the afternoon.
        assertTrue(DayClock(schedule, 7 * 60f).shadow().lean > 0)
        assertTrue(DayClock(schedule, 17 * 60f).shadow().lean < 0)
    }

    @Test
    fun `the text over the sky can be read at any minute, in both themes`() {
        for (minute in 0 until DAY) {
            val light = schedule.lightAt(minute.toFloat())
            for (one in listOf(light, light.dimmed())) for (sky in listOf(one.sky, one.horizon)) for (text in listOf(one.ink, one.quietInk)) {
                val seen = contrast(text, sky)
                assertTrue("${minute / 60}:${minute % 60} $seen", seen >= 4.5f)
            }
        }
    }

    @Test
    fun `the light changes little by little`() {
        for (minute in 1..DAY) {
            val (before, after) = schedule.lightAt(minute - 1f) to schedule.lightAt(minute.toFloat())
            for (color in listOf(Ambience::hill, Ambience::ground, Ambience::peak, Ambience::cloud)) {
                val (one, other) = color(before) to color(after)
                val jump = maxOf(kotlin.math.abs(one.red - other.red), kotlin.math.abs(one.green - other.green), kotlin.math.abs(one.blue - other.blue))
                assertTrue("${minute / 60}:${minute % 60} $jump", jump < 0.03f)
            }
            assertTrue(kotlin.math.abs(before.night - after.night) < 0.03f)
        }
        // At noon nothing has to be painted again.
        assertSame(schedule.lightAt(9 * 60f), schedule.lightAt(15 * 60f))
    }
}
