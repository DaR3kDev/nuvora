package com.dar3kdev.nuvora.core

import java.io.IOException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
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

/** New movements waiting for a connection, of one person at a time. Always used from the same thread. */
class Outbox(private val files: PhoneFiles, private val send: suspend (Waiting) -> Unit) {
    private val json = Json { ignoreUnknownKeys = true }
    private val mutable = MutableStateFlow(emptyList<Waiting>())
    private val sending = Mutex()
    private var userId: String? = null

    /** From the oldest. */
    val items = mutable.asStateFlow()

    fun open(userId: String?) {
        if (this.userId == userId) return
        this.userId = userId
        mutable.value = userId?.let(::read).orEmpty()
    }

    /** Fails when it cannot be written: then nothing was saved. */
    @Throws(IOException::class)
    fun add(item: Waiting) {
        val user = userId ?: throw IOException("Nobody is signed in")
        val items = mutable.value.filter { it.id != item.id } + item
        write(user, items)
        mutable.value = items
    }

    /** Its user no longer exists. */
    fun discardAll() = items.value.forEach { discard(it.id) }

    fun discard(id: String) {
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

    private fun change(user: String, update: (List<Waiting>) -> List<Waiting>) {
        val items = update(if (user == userId) mutable.value else read(user))
        if (user == userId) mutable.value = items
        try {
            write(user, items)
        } catch (_: IOException) {
            // The next opening sends it again, and the server knows its id.
        }
    }

    private fun nameOf(user: String) = "outbox-${user.replace(Regex("[^\\w-]"), "_")}.json"

    private fun read(user: String): List<Waiting> = try {
        files.read(nameOf(user))?.let { json.decodeFromString<List<Waiting>>(it) }.orEmpty()
    } catch (_: IllegalArgumentException) {
        emptyList()
    }

    private fun write(user: String, items: List<Waiting>) {
        if (items.isEmpty()) files.delete(nameOf(user))
        else files.write(nameOf(user), json.encodeToString(items))
    }
}
