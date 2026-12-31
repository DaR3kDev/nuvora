package com.dar3kdev.nuvora.data

import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.domain.TransferInput
import com.dar3kdev.nuvora.domain.nameOf
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/** A new movement that could not be sent. Its `id` was chosen here, so sending it twice adds it once. */
@Serializable
data class Waiting(
    val id: String,
    /** What the person reads about it. */
    val title: String,
    /** One of these two. */
    val transaction: TransactionInput? = null,
    val transfer: TransferInput? = null,
    /** Why the server did not accept it. It waits for the person to decide. */
    val problem: String? = null,
) {
    val amount: Long get() = transaction?.amount ?: transfer?.amount ?: 0
    val date: String get() = transaction?.date ?: transfer?.date.orEmpty()
}

suspend fun NuvoraApi.create(item: Waiting) {
    val record = Record(item.id, isNew = true)
    item.transaction?.let { save(record, it) }
    item.transfer?.let { save(record, it) }
}

/**
 * New movements waiting for a connection, of one person at a time. Always used from the same thread,
 * which never waits for the disk.
 */
class Outbox(private val files: PhoneFiles, private val send: suspend (Waiting) -> Unit) {
    private val json = Json { ignoreUnknownKeys = true }
    private val mutable = MutableStateFlow(emptyList<Waiting>())
    private val sending = Mutex()

    /** One change at a time: each one starts from what the previous one left on the disk. */
    private val changing = Mutex()
    private var userId: String? = null

    /** How many times it was closed. */
    private var closings = 0

    /** From the oldest. */
    val items = mutable.asStateFlow()

    suspend fun open(userId: String) {
        val closed = closings
        changing.withLock {
            if (this.userId == userId) return
            val items = read(userId)
            // They signed out while it was being read.
            if (closed != closings) return
            this.userId = userId
            mutable.value = items
        }
    }

    /** Nobody is signed in. What is waiting stays on the phone. */
    fun close() {
        closings++
        userId = null
        mutable.value = emptyList()
    }

    /** Fails when it cannot be written: then nothing was saved. */
    @Throws(IOException::class)
    suspend fun add(item: Waiting) = complete {
        val user = userId ?: throw IOException("Nobody is signed in")
        val items = mutable.value.filter { it.id != item.id } + item
        write(user, items)
        if (user == userId) mutable.value = items
    }

    /** Its user no longer exists. */
    suspend fun discardAll() {
        userId?.let { user -> change(user) { emptyList() } }
    }

    suspend fun discard(id: String) {
        userId?.let { user -> change(user) { items -> items.filter { it.id != id } } }
    }

    /** Sends what is waiting, from the oldest, and tells how many. Safe to call at any time. */
    suspend fun sendAll(): Int {
        val user = userId ?: return 0
        if (!sending.tryLock()) return 0
        var sent = 0
        try {
            for (item in mutable.value) {
                if (item.problem != null) continue
                // Another person came in while something was being sent.
                if (userId != user) break
                // Discarded while the others were being sent.
                if (mutable.value.none { it.id == item.id }) continue
                try {
                    send(item)
                    change(user) { items -> items.filter { it.id != item.id } }
                    sent++
                } catch (_: OfflineException) {
                    // The others would fail too.
                    break
                } catch (reason: SignedOutException) {
                    throw reason
                } catch (reason: ApiException) {
                    if (reason.isPassing) continue
                    change(user) { items ->
                        items.map { if (it.id == item.id) it.copy(problem = reason.message) else it }
                    }
                }
            }
        } finally {
            sending.unlock()
        }
        return sent
    }

    /** Even if who asked for it leaves: half a change would send again what was discarded. */
    private suspend fun complete(action: suspend () -> Unit) =
        withContext(NonCancellable) { changing.withLock { action() } }

    private suspend fun change(user: String, update: (List<Waiting>) -> List<Waiting>) = complete {
        val items = update(if (user == userId) mutable.value else read(user))
        if (user == userId) mutable.value = items
        try {
            write(user, items)
        } catch (_: IOException) {
            // The next opening sends it again, and the server knows its id.
        }
    }

    private fun nameOf(user: String) = "outbox-${user.replace(Regex("[^\\w-]"), "_")}.json"

    private suspend fun read(user: String): List<Waiting> = withContext(Dispatchers.IO) {
        try {
            files.read(nameOf(user))?.let { json.decodeFromString<List<Waiting>>(it) }.orEmpty()
        } catch (_: IllegalArgumentException) {
            emptyList()
        }
    }

    private suspend fun write(user: String, items: List<Waiting>) = withContext(Dispatchers.IO) {
        if (items.isEmpty()) files.delete(nameOf(user))
        else files.write(nameOf(user), json.encodeToString(items))
    }
}
