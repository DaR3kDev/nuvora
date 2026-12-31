package com.dar3kdev.nuvora.platform

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.dar3kdev.nuvora.data.Seal
import com.dar3kdev.nuvora.data.SessionStore
import java.security.GeneralSecurityException
import java.security.KeyStore
import java.security.ProviderException
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

private const val KEY = "nuvora.session"
private const val CIPHER = "AES/GCM/NoPadding"
private const val IV_BYTES = 12

/** Encrypts with a key that never leaves the secure storage of the phone. */
object PhoneSeal : Seal {
    override fun close(text: String): String = safely {
        val cipher = Cipher.getInstance(CIPHER)
        cipher.init(Cipher.ENCRYPT_MODE, key())
        Base64.encodeToString(cipher.iv + cipher.doFinal(text.toByteArray()), Base64.NO_WRAP)
    }

    override fun open(closed: String): String = safely {
        val bytes = Base64.decode(closed, Base64.NO_WRAP)
        if (bytes.size < IV_BYTES) throw GeneralSecurityException("Too short")
        val cipher = Cipher.getInstance(CIPHER)
        cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, bytes, 0, IV_BYTES))
        String(cipher.doFinal(bytes, IV_BYTES, bytes.size - IV_BYTES))
    }

    private fun safely(action: () -> String) = try {
        action()
    } catch (reason: IllegalArgumentException) {
        throw GeneralSecurityException(reason)
    } catch (reason: ProviderException) {
        throw GeneralSecurityException(reason)
    }

    // Two at once would make two keys, and what the first one closed would be lost.
    @Synchronized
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

/** Small texts, encrypted. */
class Vault(context: Context, name: String) {
    private val file = context.getSharedPreferences(name, Context.MODE_PRIVATE)

    /** Fails when something was saved but it can no longer be read. */
    @Throws(GeneralSecurityException::class)
    fun read(name: String): String? = file.getString(name, null)?.let(PhoneSeal::open)

    fun write(name: String, text: String?) {
        if (text == null) return file.edit().remove(name).apply()
        file.edit().putString(name, PhoneSeal.close(text)).apply()
    }
}

class SecureSessionStore(context: Context) : SessionStore {
    private val vault = Vault(context, "session")

    override fun read(): List<String> = try {
        vault.read(KEY)?.split('\n').orEmpty()
    } catch (_: GeneralSecurityException) {
        // The key is gone, for example after restoring the phone: they sign in again.
        emptyList()
    }

    override fun write(cookies: List<String>) =
        vault.write(KEY, cookies.joinToString("\n").ifEmpty { null })
}
