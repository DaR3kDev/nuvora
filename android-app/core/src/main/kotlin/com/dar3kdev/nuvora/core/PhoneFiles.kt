package com.dar3kdev.nuvora.core

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.nio.file.Files
import java.nio.file.StandardCopyOption

/** Texts in a private folder of the phone. */
class PhoneFiles(private val folder: File) {
    fun read(name: String): String? = try {
        File(folder, name).takeIf(File::exists)?.readText()
    } catch (_: IOException) {
        null
    }

    /** All of it or nothing: if the phone turns off halfway, the text from before stays. */
    @Throws(IOException::class)
    fun write(name: String, text: String) {
        folder.mkdirs()
        val next = File(folder, "$name.next")
        FileOutputStream(next).use {
            it.write(text.toByteArray())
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
