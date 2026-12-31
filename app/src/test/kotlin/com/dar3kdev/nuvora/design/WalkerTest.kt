package com.dar3kdev.nuvora.design

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WalkerTest {
    /** How many seconds it takes to be still, at 60 frames in each one. */
    private fun Walker.arrive(): Float {
        var frames = 0
        while (isMoving && frames < 1_000) {
            step(1 / 60f)
            frames++
        }
        assertFalse("It never stops", isMoving)
        return frames / 60f
    }

    @Test
    fun `gets to where it is told, looking there`() {
        val rabbit = Walker(100f)
        rabbit.go(500f)
        val seconds = rabbit.arrive()
        assertEquals(500f, rabbit.x, 1f)
        assertEquals(1f, rabbit.facing)
        // The person already is in the other section.
        assertTrue("It took $seconds s", seconds < 5)
        rabbit.go(460f)
        rabbit.arrive()
        assertEquals(460f, rabbit.x, 1f)
        assertEquals(-1f, rabbit.facing)
    }

    @Test
    fun `changes its mind halfway`() {
        val rabbit = Walker(0f)
        rabbit.go(400f)
        repeat(40) { rabbit.step(1 / 60f) }
        rabbit.go(0f)
        rabbit.arrive()
        assertEquals(0f, rabbit.x, 1f)
    }

    @Test
    fun `jumps where it is when it is touched, and goes to see the rest`() {
        val rabbit = Walker(200f)
        rabbit.touch(210f)
        assertTrue(rabbit.isMoving)
        rabbit.arrive()
        assertEquals(200f, rabbit.x)
        rabbit.touch(300f)
        rabbit.arrive()
        assertEquals(300f, rabbit.x, 1f)
    }

    @Test
    fun `is there at once for who does not want to see it move`() {
        val rabbit = Walker(0f)
        rabbit.put(800f)
        assertEquals(800f, rabbit.x)
        assertFalse(rabbit.isMoving)
    }
}
