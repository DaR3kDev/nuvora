package com.dar3kdev.nuvora.platform

import android.app.Application
import com.dar3kdev.nuvora.FakeProvider
import com.dar3kdev.nuvora.phoneKeySpecs
import com.dar3kdev.nuvora.phoneKeys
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
        assertFalse(lock.state.value.locked)
        lock.setPin("ana", "481526")
        assertFalse(lock.state.value.locked)

        val opened = AppLock(app)
        assertTrue(opened.state.value.locked)
        assertTrue(opened.state.value.appliesTo("ana"))
        assertFalse(opened.state.value.appliesTo("luis"))
        assertFalse(opened.accepts("000000"))
        assertEquals(1, AppLock(app).state.value.attempts.failures)
        assertTrue(opened.accepts("481526"))
        assertEquals(0, AppLock(app).state.value.attempts.failures)

        // Nothing of it can be read on the phone.
        val saved = app.getSharedPreferences("lock", 0).all.values.joinToString()
        assertFalse("hash" in saved || "481526" in saved)
        opened.remove()
        assertNull(AppLock(app).state.value.settings)
    }

    @Test
    fun `stays closed if what was saved cannot be read`() = runBlocking {
        AppLock(app).setPin("ana", "481526")
        phoneKeys.replaceAll { _, _ -> SecretKeySpec(ByteArray(32), "AES") }
        val lock = AppLock(app)
        assertTrue(lock.state.value.locked)
        assertNotNull(lock.state.value.settings)
        assertFalse(lock.accepts("481526"))
    }

    @Test
    fun `only takes the fingerprints there were when it was turned on`() {
        assertNull(biometricCipher())
        newBiometricCipher()
        val spec = phoneKeySpecs.getValue("nuvora.biometrics")
        assertTrue(spec.isUserAuthenticationRequired)
        assertTrue(spec.isInvalidatedByBiometricEnrollment)
        assertNotNull(biometricCipher())
        // What Android does when another one is added.
        phoneKeys.remove("nuvora.biometrics")
        assertNull(biometricCipher())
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
