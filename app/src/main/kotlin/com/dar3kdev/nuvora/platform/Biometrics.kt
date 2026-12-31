package com.dar3kdev.nuvora.platform

import android.Manifest
import android.content.Context
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyPermanentlyInvalidatedException
import android.security.keystore.KeyProperties
import androidx.annotation.RequiresApi
import java.security.GeneralSecurityException
import java.security.KeyStore
import java.security.ProviderException
import java.security.UnrecoverableKeyException
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import kotlin.coroutines.resume
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext

enum class BiometricSupport(val hint: String) {
    Ready("Tu teléfono la comprueba. Nuvora nunca la ve ni la guarda."),
    NotEnrolled("Primero registra tu huella o rostro en los ajustes del teléfono."),
    Unavailable("Este teléfono no tiene lector de huella ni reconocimiento facial que Nuvora pueda usar."),
}

/** Android 10 was the first one that tells it. */
fun biometricSupport(context: Context): BiometricSupport {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return BiometricSupport.Unavailable
    return when (canAuthenticate(context)) {
        BiometricManager.BIOMETRIC_SUCCESS -> BiometricSupport.Ready
        BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> BiometricSupport.NotEnrolled
        else -> BiometricSupport.Unavailable
    }
}

@RequiresApi(Build.VERSION_CODES.Q)
private fun canAuthenticate(context: Context): Int {
    val manager = context.getSystemService(BiometricManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        return manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)
    }
    @Suppress("DEPRECATION")
    return manager.canAuthenticate()
}

enum class BiometricAnswer {
    Accepted, Refused,

    /** The fingerprints or faces of the phone are not the ones there were when it was turned on. */
    Changed,
}

/**
 * Shows the prompt of the system. The phone's own PIN is not accepted: knowing how to unlock the
 * phone must not be enough to open Nuvora, neither by adding another fingerprint with it.
 *
 * @param isNew Turning it on: from now on only the fingerprints and faces that the phone has now are valid.
 */
suspend fun askBiometrics(context: Context, title: String, isNew: Boolean = false): BiometricAnswer {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || biometricSupport(context) != BiometricSupport.Ready) {
        return BiometricAnswer.Refused
    }
    return try {
        val cipher = withContext(Dispatchers.Default) { if (isNew) newBiometricCipher() else biometricCipher() }
            ?: return BiometricAnswer.Changed
        if (!prompt(context, title, cipher)) return BiometricAnswer.Refused
        // It only works if the phone did recognize the person.
        cipher.doFinal(ByteArray(1))
        BiometricAnswer.Accepted
    } catch (_: GeneralSecurityException) {
        BiometricAnswer.Refused
    } catch (_: ProviderException) {
        BiometricAnswer.Refused
    }
}

private const val KEY = "nuvora.biometrics"
private const val CIPHER = "AES/GCM/NoPadding"

/** With a new key, which Android destroys when another fingerprint or face is added. */
internal fun newBiometricCipher(): Cipher {
    val spec = KeyGenParameterSpec.Builder(KEY, KeyProperties.PURPOSE_ENCRYPT)
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setUserAuthenticationRequired(true)
        .setInvalidatedByBiometricEnrollment(true)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        spec.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
    }
    val key = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        .apply { init(spec.build()) }
        .generateKey()
    return Cipher.getInstance(CIPHER).apply { init(Cipher.ENCRYPT_MODE, key) }
}

/** With the key of when it was turned on, or nothing if it is no longer valid. */
internal fun biometricCipher(): Cipher? = try {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    (store.getKey(KEY, null) as SecretKey?)?.let { key ->
        Cipher.getInstance(CIPHER).apply { init(Cipher.ENCRYPT_MODE, key) }
    }
} catch (_: KeyPermanentlyInvalidatedException) {
    null
} catch (_: UnrecoverableKeyException) {
    null
}

@RequiresApi(Build.VERSION_CODES.Q)
@androidx.annotation.RequiresPermission(Manifest.permission.USE_BIOMETRIC)
private suspend fun prompt(context: Context, title: String, cipher: Cipher) = suspendCancellableCoroutine { waiting ->
    val cancel = CancellationSignal()
    waiting.invokeOnCancellation { cancel.cancel() }
    fun answer(accepted: Boolean) {
        if (waiting.isActive) waiting.resume(accepted)
    }
    val prompt = BiometricPrompt.Builder(context)
        .setTitle(title)
        .setConfirmationRequired(false)
        .setNegativeButton("Usar PIN", context.mainExecutor) { _, _ -> answer(false) }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        prompt.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
    }
    prompt.build().authenticate(
        BiometricPrompt.CryptoObject(cipher),
        cancel,
        context.mainExecutor,
        object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = answer(true)
            override fun onAuthenticationError(code: Int, message: CharSequence) = answer(false)
        },
    )
}
