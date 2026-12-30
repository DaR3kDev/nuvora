package com.dar3kdev.nuvora

import android.app.Application
import java.io.InputStream
import java.io.OutputStream
import java.security.Key
import java.security.KeyStoreSpi
import java.security.Provider
import java.security.SecureRandom
import java.security.Security
import java.security.cert.Certificate
import java.security.spec.AlgorithmParameterSpec
import java.util.Collections
import java.util.Date
import javax.crypto.KeyGeneratorSpi
import javax.crypto.SecretKey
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

private var phoneKey: SecretKey? = null

/** The safe of the phone, that a computer does not have. */
class FakeKeyStore : KeyStoreSpi() {
    override fun engineGetKey(alias: String, password: CharArray?): Key? = phoneKey
    override fun engineContainsAlias(alias: String) = phoneKey != null
    override fun engineIsKeyEntry(alias: String) = phoneKey != null
    override fun engineLoad(stream: InputStream?, password: CharArray?) = Unit
    override fun engineStore(stream: OutputStream?, password: CharArray?) = Unit
    override fun engineDeleteEntry(alias: String) { phoneKey = null }
    override fun engineAliases() = Collections.enumeration(listOfNotNull(phoneKey?.let { "key" }))
    override fun engineSize() = if (phoneKey == null) 0 else 1
    override fun engineGetCertificate(alias: String): Certificate? = null
    override fun engineGetCertificateAlias(cert: Certificate?): String? = null
    override fun engineGetCertificateChain(alias: String): Array<Certificate>? = null
    override fun engineGetCreationDate(alias: String) = Date(0)
    override fun engineIsCertificateEntry(alias: String) = false
    override fun engineSetCertificateEntry(alias: String, cert: Certificate?) = Unit
    override fun engineSetKeyEntry(alias: String, key: Key?, password: CharArray?, chain: Array<out Certificate>?) = Unit
    override fun engineSetKeyEntry(alias: String, key: ByteArray?, chain: Array<out Certificate>?) = Unit
}

class FakeKeyGenerator : KeyGeneratorSpi() {
    override fun engineInit(random: SecureRandom?) = Unit
    override fun engineInit(params: AlgorithmParameterSpec?, random: SecureRandom?) = Unit
    override fun engineInit(size: Int, random: SecureRandom?) = Unit
    override fun engineGenerateKey(): SecretKey =
        SecretKeySpec(ByteArray(32).also(SecureRandom()::nextBytes), "AES").also { phoneKey = it }
}

private class FakeProvider : Provider("AndroidKeyStore", 1.0, "") {
    init {
        put("KeyStore.AndroidKeyStore", FakeKeyStore::class.java.name)
        put("KeyGenerator.AES", FakeKeyGenerator::class.java.name)
    }
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = Application::class)
class AppLockTest {
    private val app = RuntimeEnvironment.getApplication()

    @Before
    fun putKeyStore() {
        phoneKey = null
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
        phoneKey = SecretKeySpec(ByteArray(32), "AES")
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
