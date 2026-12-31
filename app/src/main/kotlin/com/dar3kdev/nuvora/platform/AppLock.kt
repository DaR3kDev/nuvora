package com.dar3kdev.nuvora.platform

import android.content.Context
import android.os.SystemClock
import android.util.Base64
import java.security.GeneralSecurityException
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

const val PIN_LENGTH = 6

/** Minutes away from the app before it asks to unlock. Zero locks it as soon as it is left. */
val lockDelays = listOf(0, 1, 5, 15)

private const val SETTINGS = "lock"
private const val ATTEMPTS = "attempts"
private const val ROUNDS = 120_000

private const val FREE_FAILURES = 5
private const val FIRST_WAIT = 30_000L
private const val LONGEST_WAIT = 60 * 60_000L

/** The waits depend on the clock of the phone, which whoever holds it can change. This does not. */
private const val MAX_FAILURES = 10

@Serializable
data class LockSettings(
    /** The lock belongs to one user. Nothing when what was saved could not be read. */
    val userId: String?,
    val salt: String = "",
    val hash: String = "",
    /** Whether to offer it. The fingerprint or face itself never leaves the system. */
    val biometrics: Boolean = false,
    val delay: Int = 1,
)

@Serializable
data class Attempts(
    val failures: Int = 0,
    /** Milliseconds since 1970. */
    val blockedUntil: Long = 0,
) {
    /** No other PIN is accepted: the way in is the fingerprint, the face or signing in again. */
    val exhausted: Boolean get() = failures >= MAX_FAILURES

    /** From the fifth wrong PIN on, each one doubles the wait: 30 s, 1 min… up to an hour. */
    fun failed(now: Long): Attempts {
        val total = failures + 1
        if (total < FREE_FAILURES) return Attempts(total)
        val wait = minOf(FIRST_WAIT shl minOf(total - FREE_FAILURES, 10), LONGEST_WAIT)
        return Attempts(total, now + wait)
    }
}

data class LockState(
    /** Nothing when there is no lock. */
    val settings: LockSettings?,
    val attempts: Attempts,
    val locked: Boolean,
) {
    /** Another person's lock on the same phone does not apply. */
    fun appliesTo(userId: String?) =
        settings?.let { it.userId == null || userId == null || it.userId == userId } == true
}

/** Why a PIN cannot be used, if it cannot. */
fun checkPin(pin: String): String? {
    if (!Regex("\\d{$PIN_LENGTH}").matches(pin)) return "El PIN debe tener $PIN_LENGTH números."
    val step = pin.zipWithNext { a, b -> b - a }.distinct().singleOrNull()
    return if (step in listOf(0, 1, -1)) "Elige un PIN más difícil que 123456 o 111111." else null
}

/** Before version 3 the PIN was kept like this. The first time it is right, it is kept again as now. */
const val OLD_HASH = "sha256:"

/** The PIN of the app, apart from the one of the phone. */
class AppLock(context: Context) {
    private val vault = Vault(context, "lock")
    private val json = Json { ignoreUnknownKeys = true }

    /** Starts locked whenever there is a lock, so closing the app also locks it. */
    private val mutable = MutableStateFlow(readSettings().let { LockState(it, readAttempts(), locked = it != null) })
    val state = mutable.asStateFlow()
    private val settings get() = state.value.settings
    private val attempts get() = state.value.attempts
    private var leftAt: Long? = null

    private fun readSettings(): LockSettings? = try {
        vault.read(SETTINGS)?.let { json.decodeFromString<LockSettings>(it) }
    } catch (_: GeneralSecurityException) {
        // Damaged settings must not open the app: no PIN matches these.
        LockSettings(userId = null)
    } catch (_: IllegalArgumentException) {
        LockSettings(userId = null)
    }

    private fun readAttempts(): Attempts = try {
        vault.read(ATTEMPTS)?.let { json.decodeFromString<Attempts>(it) } ?: Attempts()
    } catch (_: GeneralSecurityException) {
        Attempts()
    }

    private fun setLocked(locked: Boolean) = mutable.update { it.copy(locked = locked) }

    /** The app is no longer on screen. */
    fun leave() {
        leftAt = SystemClock.elapsedRealtime()
        if (settings?.delay == 0) setLocked(true)
    }

    fun comeBack() {
        val since = leftAt ?: return
        leftAt = null
        val delay = settings?.delay ?: return
        if (SystemClock.elapsedRealtime() - since >= delay * 60_000L) setLocked(true)
    }

    fun unlock() {
        if (attempts.failures > 0) save(Attempts())
        setLocked(false)
    }

    /** Whether the PIN is right. Wrong ones count towards the wait, wherever they are typed. */
    suspend fun accepts(pin: String): Boolean {
        val saved = settings ?: return false
        val now = System.currentTimeMillis()
        if (attempts.exhausted || now < attempts.blockedUntil) return false
        // Counted before checking, so closing the app halfway does not give free attempts.
        save(attempts.failed(now))
        val isOld = saved.hash.startsWith(OLD_HASH)
        suspend fun typed() = if (isOld) OLD_HASH + oldDigest(pin, saved.salt) else digest(pin, saved.salt)
        val right = saved.hash.isNotEmpty() && MessageDigest.isEqual(typed().toByteArray(), saved.hash.toByteArray())
        if (right) save(Attempts())
        if (right && isOld) {
            val salt = newSalt()
            val hash = digest(pin, salt)
            change { saved.copy(salt = salt, hash = hash) }
        }
        return right
    }

    /** Turns the lock on, or changes the PIN and keeps the other settings. */
    suspend fun setPin(userId: String, pin: String) {
        val salt = newSalt()
        val hash = digest(pin, salt)
        val kept = settings?.takeIf { it.userId == userId } ?: LockSettings(userId)
        change { kept.copy(salt = salt, hash = hash) }
        save(Attempts())
        // Any lock that belonged to someone else ended with this one.
        setLocked(false)
    }

    /** The lock that the app had before this one. */
    fun adopt(old: LockSettings, attempts: Attempts) {
        mutable.update { it.copy(settings = old, locked = true) }
        change { old }
        save(attempts)
    }

    fun update(change: LockSettings.() -> LockSettings) {
        val now = settings ?: return
        change { now.change() }
    }

    private fun change(next: () -> LockSettings) {
        val value = next()
        vault.write(SETTINGS, json.encodeToString(value))
        mutable.update { it.copy(settings = value) }
    }

    private fun save(next: Attempts) {
        vault.write(ATTEMPTS, json.encodeToString(next))
        mutable.update { it.copy(attempts = next) }
    }

    fun remove() {
        vault.write(SETTINGS, null)
        vault.write(ATTEMPTS, null)
        mutable.value = LockState(settings = null, Attempts(), locked = false)
    }

    private fun newSalt() = Base64.encodeToString(ByteArray(16).also(SecureRandom()::nextBytes), Base64.NO_WRAP)

    private fun oldDigest(pin: String, salt: String) =
        MessageDigest.getInstance("SHA-256").digest("$salt:$pin".toByteArray()).joinToString("") { "%02x".format(it) }

    /** Slow on purpose: there are only a million PINs. */
    private suspend fun digest(pin: String, salt: String): String = withContext(Dispatchers.Default) {
        val spec = PBEKeySpec(pin.toCharArray(), Base64.decode(salt, Base64.NO_WRAP), ROUNDS, 256)
        val bytes = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        Base64.encodeToString(bytes, Base64.NO_WRAP)
    }
}
