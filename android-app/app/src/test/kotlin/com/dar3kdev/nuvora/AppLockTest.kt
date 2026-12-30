package com.dar3kdev.nuvora

import android.app.Application
import java.security.Security
import javax.crypto.spec.SecretKeySpec
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = Application::class)
class AppLockTest {
    private val app = RuntimeEnvironment.getApplication()

    @Before
    fun putKeyStore() {
        phoneKeys.clear()
        Security.addProvider(FakeProvider())
    }

    @After fun takeKeyStore() = Security.removeProvider("AndroidKeyStore")

    @Test
    fun `opens only with its PIN, also after closing the app`() = runBlocking {
        val lock = AppLock(app)
        assertFalse(lock.locked)
        lock.setPin("ana", "481526")
        assertFalse(lock.locked)

        val opened = AppLock(app)
        assertTrue(opened.locked)
        assertTrue(opened.appliesTo("ana"))
        assertFalse(opened.appliesTo("luis"))
        assertFalse(opened.accepts("000000"))
        assertEquals(1, AppLock(app).attempts.failures)
        assertTrue(opened.accepts("481526"))
        assertEquals(0, AppLock(app).attempts.failures)

        // Nothing of it can be read on the phone.
        val saved = app.getSharedPreferences("lock", 0).all.values.joinToString()
        assertFalse("hash" in saved || "481526" in saved)
        opened.remove()
        assertNull(AppLock(app).settings)
    }

    @Test
    fun `stays closed if what was saved cannot be read`() = runBlocking {
        AppLock(app).setPin("ana", "481526")
        phoneKeys.replaceAll { _, _ -> SecretKeySpec(ByteArray(32), "AES") }
        val lock = AppLock(app)
        assertTrue(lock.locked)
        assertNotNull(lock.settings)
        assertFalse(lock.accepts("481526"))
    }

    @Test
    fun `makes whoever guesses wait more each time`() {
        var attempts = Attempts()
        val waits = (1..12).map {
            attempts = attempts.failed(0)
            attempts.blockedUntil / 1000
        }
        assertEquals(listOf(0L, 0, 0, 0, 30, 60, 120, 240, 480, 960, 1920, 3600), waits)
        assertTrue(attempts.exhausted)
        assertNull(checkPin("481526"))
        for (easy in listOf("111111", "123456", "654321", "12345", "48152a")) assertNotNull(easy, checkPin(easy))
    }
}
