package com.dar3kdev.nuvora

import android.security.keystore.KeyGenParameterSpec
import java.io.InputStream
import java.io.OutputStream
import java.security.Key
import java.security.KeyStoreSpi
import java.security.Provider
import java.security.SecureRandom
import java.security.cert.Certificate
import java.security.spec.AlgorithmParameterSpec
import java.util.Collections
import java.util.Date
import javax.crypto.KeyGeneratorSpi
import javax.crypto.SecretKey
import javax.crypto.spec.SecretKeySpec

/** What the safe of the phone holds, by its name. */
val phoneKeys = mutableMapOf<String, Key>()

/** How each one was asked for. */
val phoneKeySpecs = mutableMapOf<String, KeyGenParameterSpec>()

/** The safe of the phone, that a computer does not have. */
class FakeKeyStore : KeyStoreSpi() {
    override fun engineGetKey(alias: String, password: CharArray?): Key? = phoneKeys[alias]
    override fun engineContainsAlias(alias: String) = alias in phoneKeys
    override fun engineIsKeyEntry(alias: String) = alias in phoneKeys
    override fun engineLoad(stream: InputStream?, password: CharArray?) = Unit
    override fun engineStore(stream: OutputStream?, password: CharArray?) = Unit
    override fun engineDeleteEntry(alias: String) { phoneKeys.remove(alias) }
    override fun engineAliases() = Collections.enumeration(phoneKeys.keys)
    override fun engineSize() = phoneKeys.size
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
    private lateinit var spec: KeyGenParameterSpec

    override fun engineInit(random: SecureRandom?) = Unit
    override fun engineInit(params: AlgorithmParameterSpec?, random: SecureRandom?) {
        spec = params as KeyGenParameterSpec
    }
    override fun engineInit(size: Int, random: SecureRandom?) = Unit
    override fun engineGenerateKey(): SecretKey =
        SecretKeySpec(ByteArray(32).also(SecureRandom()::nextBytes), "AES").also {
            phoneKeys[spec.keystoreAlias] = it
            phoneKeySpecs[spec.keystoreAlias] = spec
        }
}

class FakeProvider : Provider("AndroidKeyStore", 1.0, "") {
    init {
        put("KeyStore.AndroidKeyStore", FakeKeyStore::class.java.name)
        put("KeyGenerator.AES", FakeKeyGenerator::class.java.name)
    }
}
