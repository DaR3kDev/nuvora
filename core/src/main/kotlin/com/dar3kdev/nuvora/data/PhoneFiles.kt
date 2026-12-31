package com.dar3kdev.nuvora.data

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.security.GeneralSecurityException

/** Makes a text unreadable out of this phone. */
interface Seal {
    @Throws(GeneralSecurityException::class)
    fun close(text: String): String

    /** Fails when it was not closed here, or its key is gone. */
    @Throws(GeneralSecurityException::class)
    fun open(closed: String): String
}

/**
 * Texts in a private folder of the phone. It waits for the disk: not for the thread of the screen.
 *
 * @property seal Only for what can be asked again to the server: without its key it is lost.
 */
class PhoneFiles(private val folder: File, private val seal: Seal? = null) {
    fun read(name: String): String? = try {
        File(folder, name).takeIf(File::exists)?.readText()?.let { seal?.open(it) ?: it }
    } catch (_: IOException) {
        null
    } catch (_: GeneralSecurityException) {
        null
    }

    /** All of it or nothing: if the phone turns off halfway, the text from before stays. */
    @Throws(IOException::class)
    fun write(name: String, text: String) {
        val kept = try {
            seal?.close(text) ?: text
        } catch (reason: GeneralSecurityException) {
            throw IOException(reason)
        }
        folder.mkdirs()
        val next = File(folder, "$name.next")
        FileOutputStream(next).use {
            it.write(kept.toByteArray())
            it.fd.sync()
        }
        Files.move(next.toPath(), File(folder, name).toPath(), StandardCopyOption.REPLACE_EXISTING)
    }

    fun clear() {
        folder.deleteRecursively()
    }

    fun delete(name: String) {
        File(folder, name).delete()
    }
}
