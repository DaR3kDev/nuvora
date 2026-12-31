package com.dar3kdev.nuvora

import android.os.SystemClock
import com.dar3kdev.nuvora.data.NuvoraApi
import com.dar3kdev.nuvora.data.OfflineException
import com.dar3kdev.nuvora.data.PhoneFiles
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json

private const val FRESH_MS = 30_000L

/** How many of the ones that do not stay on the phone are remembered, such as searches. */
private const val MAX_PASSING = 20

/**
 * What the screens that are not always open asked the server. It is remembered to show it again at
 * once, and it stays on the phone to see it without a connection.
 */
class Answers(private val api: NuvoraApi, private val files: PhoneFiles) {
    private class Kept(val value: Any, val at: Long)

    private val json = Json { ignoreUnknownKeys = true }
    private val memory = mutableMapOf<String, Kept>()

    /** The keys of the ones that do not stay on the phone, from the oldest. */
    private val passing = LinkedHashSet<String>()

    /** What someone asked cannot reach the disk after deleting what was theirs. */
    private val disk = Mutex()

    private val changes = MutableStateFlow(0)

    /** Grows when something was saved: what is on screen has to be asked again. */
    val version = changes.asStateFlow()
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
            val saved = if (keep) onDisk(asker) { files.read(name)?.let { read(it, type) } } else null
            return (saved ?: throw reason) to true
        }
        // Someone else can have signed in meanwhile.
        if (asker == owner) {
            memory[key] = Kept(value, SystemClock.elapsedRealtime())
            if (!keep) {
                passing -= key
                passing += key
                if (passing.size > MAX_PASSING) passing.first().let {
                    passing -= it
                    memory -= it
                }
            }
            if (keep) {
                try {
                    onDisk(asker) { files.write(name, json.encodeToString(type, value)) }
                } catch (_: IOException) {
                    // Without space it is only seen with a connection.
                }
            }
        }
        return value to false
    }

    /** Nothing when someone else signed in meanwhile. */
    private suspend fun <T> onDisk(asker: Int, action: () -> T): T? = disk.withLock {
        if (asker == owner) withContext(Dispatchers.IO) { action() } else null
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
        changes.update { it + 1 }
    }

    /** Of who signed out. */
    suspend fun clear() {
        owner++
        memory.clear()
        passing.clear()
        withContext(NonCancellable) {
            disk.withLock { withContext(Dispatchers.IO) { files.clear() } }
        }
    }
}
