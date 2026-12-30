package com.dar3kdev.nuvora

import android.os.SystemClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import com.dar3kdev.nuvora.core.NuvoraApi
import com.dar3kdev.nuvora.core.OfflineException
import com.dar3kdev.nuvora.core.PhoneFiles
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json

private const val FRESH_MS = 30_000L

/**
 * What the screens that are not always open asked the server. It is remembered to show it again at
 * once, and it stays on the phone to see it without a connection.
 */
class Answers(private val api: NuvoraApi, private val files: PhoneFiles) {
    private class Kept(val value: Any, val at: Long)

    private val json = Json { ignoreUnknownKeys = true }
    private val memory = mutableMapOf<String, Kept>()

    /** Grows when something was saved: what is on screen has to be asked again. */
    var version by mutableIntStateOf(0)
        private set
    private var owner = 0

    fun isFresh(key: String) = memory[key]?.let { SystemClock.elapsedRealtime() - it.at < FRESH_MS } == true

    @Suppress("UNCHECKED_CAST")
    fun <T : Any> known(key: String): T? = memory[key]?.value as T?

    /** What was answered a moment ago or, if it is not known, the answer of now. */
    suspend fun <T : Any> get(question: Question<T>): T =
        (if (isFresh(question.key)) known<T>(question.key) else null)
            ?: ask(question.key, question.type, keep = true, question.read).first

    /** The answer, and whether it is an old one because there is no connection. */
    suspend fun <T : Any> ask(
        key: String,
        type: KSerializer<T>,
        keep: Boolean,
        read: suspend NuvoraApi.() -> T,
    ): Pair<T, Boolean> {
        val asker = owner
        val name = "${key.replace(Regex("[^\\w-]"), "_")}.json"
        val value = try {
            api.read()
        } catch (reason: OfflineException) {
            val saved = if (keep) withContext(Dispatchers.IO) { files.read(name) } else null
            return (saved?.let { read(it, type) } ?: throw reason) to true
        }
        // Someone else can have signed in meanwhile.
        if (asker == owner) {
            memory[key] = Kept(value, SystemClock.elapsedRealtime())
            if (keep) {
                try {
                    files.write(name, json.encodeToString(type, value))
                } catch (_: IOException) {
                    // Without space it is only seen with a connection.
                }
            }
        }
        return value to false
    }

    private fun <T> read(text: String, type: KSerializer<T>): T? = try {
        json.decodeFromString(type, text)
    } catch (_: IllegalArgumentException) {
        // Of a version that kept something else.
        null
    }

    /** Something changed on the server. */
    fun expire() {
        for ((key, kept) in memory.toMap()) memory[key] = Kept(kept.value, -FRESH_MS)
        version++
    }

    /** Of who signed out. */
    fun clear() {
        owner++
        memory.clear()
        files.clear()
    }
}
