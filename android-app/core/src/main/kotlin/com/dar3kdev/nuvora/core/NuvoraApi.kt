package com.dar3kdev.nuvora.core

import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.SerializationException
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonObject
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody

/** Its message can be shown to the person. */
open class ApiException(message: String) : IOException(message)

/** The session ended: they have to sign in again. */
class SignedOutException : ApiException("Tu sesión terminó. Vuelve a entrar.")

private val messages = mapOf(
    "INVALID_USERNAME_OR_PASSWORD" to "El usuario o la contraseña no coinciden.",
    "INVALID_EMAIL_OR_PASSWORD" to "El correo o la contraseña no coinciden.",
    "INVALID_USERNAME" to "El usuario o la contraseña no coinciden.",
    "USERNAME_TOO_SHORT" to "El usuario o la contraseña no coinciden.",
    "USERNAME_TOO_LONG" to "El usuario o la contraseña no coinciden.",
    "TOO_MANY_ATTEMPTS" to "Hubo demasiados intentos con este usuario. Espera una hora.",
)

/**
 * What is being saved. The `id` of a new one is chosen before sending it, so sending it again after a
 * lost connection cannot create it twice.
 */
data class Record(val id: String, val isNew: Boolean)

/** The same routes that the current app and the web use. */
class NuvoraApi(server: String, store: SessionStore) {
    private val server = server.toHttpUrl()
    private val cookies = SessionCookies(store, this.server)
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }
    private val client = OkHttpClient.Builder()
        .cookieJar(cookies)
        // A connection that hangs would leave the button to save turned off.
        .callTimeout(30, TimeUnit.SECONDS)
        .build()

    val hasSession: Boolean get() = !cookies.isEmpty()

    suspend fun signIn(user: String, password: String) {
        cookies.clear()
        val name = user.trim()
        if ('@' in name) auth("sign-in/email", mapOf("email" to name, "password" to password))
        else auth("sign-in/username", mapOf("username" to name, "password" to password))
    }

    /** Leaves this phone even without a connection. */
    suspend fun signOut() {
        try {
            auth("sign-out", emptyMap())
        } catch (_: ApiException) {
            // On the server it ends by itself some days later.
        } finally {
            cookies.clear()
        }
    }

    suspend fun user(): User {
        val answer = json.decodeOrFail<SessionAnswer?>(send("api/auth/get-session").text)
        if (answer == null) endSession()
        return answer.user
    }

    suspend fun summary(month: Month): Summary = get("api/summary", month)
    suspend fun transactions(month: Month): List<Transaction> = get("api/transactions", month)
    suspend fun transfers(month: Month): List<Transfer> = get("api/transfers", month)
    suspend fun categories(): List<Category> = get("api/categories")
    suspend fun accounts(): List<Account> = get("api/accounts")
    suspend fun pockets(): List<Pocket> = get("api/pockets")
    suspend fun pocketMovements(id: String): List<PocketMovement> = get("api/pockets/$id/movements")

    suspend fun save(record: Record, input: TransactionInput) = save("transactions", record, input)
    suspend fun save(record: Record, input: TransferInput) = save("transfers", record, input)
    suspend fun save(record: Record, input: AccountInput) = save("accounts", record, input)
    suspend fun save(record: Record, input: PocketInput) = save("pockets", record, input)

    suspend fun deleteTransaction(id: String) = write("DELETE", "api/transactions/$id")
    suspend fun deleteTransfer(id: String) = write("DELETE", "api/transfers/$id")
    suspend fun deleteAccount(id: String) = write("DELETE", "api/accounts/$id")
    suspend fun deletePocket(id: String) = write("DELETE", "api/pockets/$id")

    suspend fun setArchived(accountId: String, archived: Boolean) =
        write("PUT", "api/accounts/$accountId/status", json.encodeToString(mapOf("archived" to archived)))

    suspend fun setStatus(pocketId: String, status: PocketStatus) =
        write("PUT", "api/pockets/$pocketId/status", json.encodeToString(mapOf("status" to status)))

    /** The `id` is chosen before sending: sending it twice moves the money once. */
    suspend fun move(id: String, input: PocketMove) {
        // Each type of movement only takes its own pockets.
        val given = json.encodeToJsonElement(input).jsonObject.filterValues { it != JsonNull }
        write("POST", "api/pocket-movements", JsonObject(given + ("id" to JsonPrimitive(id))).toString())
    }

    /** Records what has a date and nobody writes down, such as monthly contributions. How many. */
    suspend fun recordScheduled(): Int {
        val answer = send("api/pocket-schedule", "{}")
        if (!answer.isSuccessful) fail(answer)
        return json.decodeOrFail<Scheduled>(answer.text).made
    }

    private suspend inline fun <reified T> save(path: String, record: Record, input: T) {
        val fields = json.encodeToJsonElement(input).jsonObject
        if (record.isNew) {
            write("POST", "api/$path", JsonObject(fields + ("id" to JsonPrimitive(record.id))).toString())
        } else {
            write("PUT", "api/$path/${record.id}", fields.toString())
        }
    }

    private suspend fun write(method: String, path: String, body: String? = null) {
        val answer = send(path, body, method = method)
        if (!answer.isSuccessful) fail(answer)
    }

    private suspend inline fun <reified T> get(path: String, month: Month? = null): T {
        val answer = send(path, month = month)
        if (!answer.isSuccessful) fail(answer)
        return json.decodeOrFail(answer.text)
    }

    private suspend fun auth(path: String, body: Map<String, String>) {
        val answer = send("api/auth/$path", json.encodeToString(body))
        if (answer.isSuccessful) return
        val code = runCatching { json.decodeFromString<Problem>(answer.text).code }.getOrNull()
        throw ApiException(
            messages[code] ?: when {
                answer.status == 429 -> "Demasiados intentos. Espera un momento."
                answer.status >= 500 -> "El servidor falló. Espera un momento y vuelve a intentarlo."
                else -> "No se pudo completar. Inténtalo de nuevo. (${answer.status})"
            },
        )
    }

    private fun fail(answer: Answer): Nothing {
        if (answer.status == 401) endSession()
        val told = runCatching { json.decodeFromString<Problem>(answer.text).error }.getOrNull()
        throw ApiException(told ?: "El servidor no respondió bien. Inténtalo de nuevo.")
    }

    private fun endSession(): Nothing {
        cookies.clear()
        throw SignedOutException()
    }

    private suspend fun send(
        path: String,
        body: String? = null,
        month: Month? = null,
        method: String = if (body == null) "GET" else "POST",
    ): Answer {
        val url = server.newBuilder().addPathSegments(path)
        if (month != null) url.addQueryParameter("month", month.key)
        val request = Request.Builder()
            .url(url.build())
            // The server only accepts sessions from the web or from the app, which says it like this.
            .header("expo-origin", "nuvora://")
            .method(method, body?.let(::jsonBody))
            .build()
        return withContext(Dispatchers.IO) {
            try {
                client.newCall(request).execute().use { Answer(it.code, it.body.string()) }
            } catch (_: IOException) {
                throw ApiException("No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.")
            }
        }
    }

    // Without the charset that OkHttp adds to a text.
    private fun jsonBody(text: String): RequestBody =
        text.toByteArray().toRequestBody("application/json".toMediaType())

    private inline fun <reified T> Json.decodeOrFail(text: String): T =
        try {
            decodeFromString<T>(text)
        } catch (_: SerializationException) {
            throw ApiException("El servidor no respondió bien. Inténtalo de nuevo.")
        }

    private class Answer(val status: Int, val text: String) {
        val isSuccessful get() = status in 200..299
    }

    @Serializable
    private class SessionAnswer(val user: User)

    @Serializable
    private class Scheduled(val made: Int)

    @Serializable
    private class Problem(val code: String? = null, val error: String? = null)
}
