package com.dar3kdev.nuvora

import android.Manifest
import android.content.Context
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import androidx.annotation.RequiresApi
import kotlin.coroutines.resume
import kotlinx.coroutines.suspendCancellableCoroutine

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

/**
 * Shows the prompt of the system. The phone's own PIN is not accepted: knowing how to unlock the
 * phone must not be enough to open Nuvora.
 */
suspend fun askBiometrics(context: Context, title: String): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || biometricSupport(context) != BiometricSupport.Ready) return false
    return prompt(context, title)
}

@RequiresApi(Build.VERSION_CODES.Q)
@androidx.annotation.RequiresPermission(Manifest.permission.USE_BIOMETRIC)
private suspend fun prompt(context: Context, title: String) = suspendCancellableCoroutine { waiting ->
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
        cancel,
        context.mainExecutor,
        object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = answer(true)
            override fun onAuthenticationError(code: Int, message: CharSequence) = answer(false)
        },
    )
}
