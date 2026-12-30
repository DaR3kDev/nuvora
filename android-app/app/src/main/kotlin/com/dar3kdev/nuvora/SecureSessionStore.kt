package com.dar3kdev.nuvora

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.dar3kdev.nuvora.core.SessionStore
import java.security.GeneralSecurityException
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

private const val KEY = "nuvora.session"
private const val CIPHER = "AES/GCM/NoPadding"
private const val IV_BYTES = 12

/** The session, encrypted with a key that never leaves the secure storage of the phone. */
class SecureSessionStore(context: Context) : SessionStore {
    private val file = context.getSharedPreferences("session", Context.MODE_PRIVATE)

    override fun read(): List<String> {
        val saved = file.getString(KEY, null) ?: return emptyList()
        return try {
            val bytes = Base64.decode(saved, Base64.NO_WRAP)
            val cipher = Cipher.getInstance(CIPHER)
            cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, bytes, 0, IV_BYTES))
            String(cipher.doFinal(bytes, IV_BYTES, bytes.size - IV_BYTES)).split('\n')
        } catch (_: GeneralSecurityException) {
            // The key is gone, for example after restoring the phone: they sign in again.
            emptyList()
        } catch (_: IllegalArgumentException) {
            emptyList()
        }
    }

    override fun write(cookies: List<String>) {
        if (cookies.isEmpty()) return file.edit().remove(KEY).apply()
        val cipher = Cipher.getInstance(CIPHER)
        cipher.init(Cipher.ENCRYPT_MODE, key())
        val text = cipher.iv + cipher.doFinal(cookies.joinToString("\n").toByteArray())
        file.edit().putString(KEY, Base64.encodeToString(text, Base64.NO_WRAP)).apply()
    }

    private fun key(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(KEY, null) as SecretKey?)?.let { return it }
        val use = KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
        val spec = KeyGenParameterSpec.Builder(KEY, use)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .build()
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
            .apply { init(spec) }
            .generateKey()
    }
}
