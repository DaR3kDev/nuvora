package com.dar3kdev.nuvora.data

import com.dar3kdev.nuvora.domain.Account
import com.dar3kdev.nuvora.domain.AccountInput
import com.dar3kdev.nuvora.domain.Budget
import com.dar3kdev.nuvora.domain.CardAnswer
import com.dar3kdev.nuvora.domain.Category
import com.dar3kdev.nuvora.domain.CategoryInput
import com.dar3kdev.nuvora.domain.Debt
import com.dar3kdev.nuvora.domain.DebtInput
import com.dar3kdev.nuvora.domain.Device
import com.dar3kdev.nuvora.domain.Found
import com.dar3kdev.nuvora.domain.History
import com.dar3kdev.nuvora.domain.ImportedRow
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.PaymentInput
import com.dar3kdev.nuvora.domain.Pocket
import com.dar3kdev.nuvora.domain.PocketInput
import com.dar3kdev.nuvora.domain.PocketMove
import com.dar3kdev.nuvora.domain.PocketMovement
import com.dar3kdev.nuvora.domain.PocketStatus
import com.dar3kdev.nuvora.domain.Recurring
import com.dar3kdev.nuvora.domain.RecurringInput
import com.dar3kdev.nuvora.domain.SalaryMonth
import com.dar3kdev.nuvora.domain.SalaryPlan
import com.dar3kdev.nuvora.domain.SearchQuery
import com.dar3kdev.nuvora.domain.Streak
import com.dar3kdev.nuvora.domain.Summary
import com.dar3kdev.nuvora.domain.Transaction
import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.domain.Transfer
import com.dar3kdev.nuvora.domain.TransferInput
import com.dar3kdev.nuvora.domain.User
import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody

/** Its message can be shown to the person. */
open class ApiException(
    message: String,
    /** What the server answered, when it did. */
    val status: Int? = null,
) : IOException(message) {
    /** A problem of the server, or of having asked too much. The rest will always fail. */
    val isPassing: Boolean get() = status == null || status >= 500 || status == 408 || status == 429
}

/** The server could not be reached. */
class OfflineException : ApiException("No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.")

/** The session ended: they have to sign in again. */
class SignedOutException : ApiException("Tu sesión terminó. Vuelve a entrar.")

private val messages = mapOf(
    "INVALID_USERNAME_OR_PASSWORD" to "El usuario o la contraseña no coinciden.",
    "INVALID_USERNAME" to "El usuario o la contraseña no coinciden.",
    "USERNAME_TOO_SHORT" to "El usuario o la contraseña no coinciden.",
    "USERNAME_TOO_LONG" to "El usuario o la contraseña no coinciden.",
    "TOO_MANY_ATTEMPTS" to
        "Hubo demasiados intentos con este usuario. Espera una hora o entra con tu código de recuperación.",
    "INVALID_PASSWORD" to "La contraseña no es correcta.",
    "INVALID_RECOVERY_CODE" to "El usuario o el código no coinciden.",
    "COMMON_PASSWORD" to "Esa contraseña es de las más usadas. Elige otra.",
    "USERNAME_IS_ALREADY_TAKEN" to "Ese usuario ya está en uso. Prueba con otro.",
)

/**
 * What is being saved. The `id` of a new one is chosen before sending it, so sending it again after a
 * lost connection cannot create it twice.
 */
data class Record(val id: String, val isNew: Boolean)

/** How many the server takes at once. */
private const val MAX_IMPORTED = 150

@Serializable
data class Exported(val count: Int, val csv: String)

/** The routes of `nuvora-api`, which the web uses too. */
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
        auth("sign-in/username", mapOf("username" to user.trim(), "password" to password))
    }

    suspend fun signUp(username: String, password: String) {
        cookies.clear()
        // Its address is older than the server: there are no emails.
        auth("sign-up/email", mapOf("name" to username, "username" to username, "password" to password))
    }

    /** Changes a forgotten password and signs in. The code is used up, and another one takes its place. */
    suspend fun recover(user: String, code: String, password: String): String {
        cookies.clear()
        return codeIn(auth("sign-in/recovery", mapOf("user" to user, "code" to code, "password" to password)))
    }

    /** Replaces the previous code, which stops working. */
    suspend fun createRecoveryCode(password: String): String =
        codeIn(auth("recovery-code", mapOf("password" to password)))

    private fun codeIn(text: String) = json.decodeOrFail<RecoveryCode>(text).code

    /** The `username` only when it changes. */
    suspend fun updateProfile(name: String, username: String?, image: String?) {
        val fields = buildJsonObject {
            put("name", name)
            put("image", image)
            if (username != null) put("username", username)
        }
        auth("update-user", "$fields")
    }

    suspend fun saveMonthStart(day: Int) {
        auth("update-user", "${buildJsonObject { put("monthStart", day) }}")
    }

    /** Whoever was signed in somewhere else with the old one has to sign in again. */
    suspend fun changePassword(current: String, next: String) {
        val fields = buildJsonObject {
            put("currentPassword", current)
            put("newPassword", next)
            put("revokeOtherSessions", true)
        }
        auth("change-password", "$fields")
    }

    /** Deletes the user and everything they recorded. There is no way back. */
    suspend fun deleteUser(password: String) {
        auth("delete-user", mapOf("password" to password))
        cookies.clear()
    }

    /** This one first. */
    suspend fun devices(): List<Device> = get("api/devices")

    /** Without an `id`, all of them except this one. */
    suspend fun closeDevice(id: String?) = write("DELETE", if (id == null) "api/devices" else "api/devices/$id")

    /** Leaves this phone even without a connection. Whether it ended on the server too: if not, it does some days later. */
    suspend fun signOut(): Boolean {
        return try {
            auth("sign-out", emptyMap())
            true
        } catch (_: SignedOutException) {
            true
        } catch (_: ApiException) {
            false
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

    suspend fun save(record: Record, input: TransactionInput) = sendRecord("transactions", record, input)
    suspend fun save(record: Record, input: TransferInput) = sendRecord("transfers", record, input)
    suspend fun save(record: Record, input: AccountInput) = sendRecord("accounts", record, input)
    suspend fun save(record: Record, input: PocketInput) = sendRecord("pockets", record, input)

    suspend fun budgets(month: Month): List<Budget> = get("api/budgets", month)
    suspend fun recurring(): List<Recurring> = get("api/recurring")
    suspend fun debts(): List<Debt> = get("api/debts")
    suspend fun salary(month: Month): SalaryMonth = get("api/salary-plan", month)
    suspend fun history(last: Month): History = get("api/history", last)
    suspend fun card(accountId: String): CardAnswer = get("api/accounts/$accountId/card")
    suspend fun streak(day: String): Streak = get("api/streak", mapOf("day" to day))

    suspend fun search(query: SearchQuery): Found = query.run {
        get(
            "api/transactions/search",
            mapOf("text" to text, "kind" to kind, "from" to from, "to" to to, "min" to min?.toString(), "max" to max?.toString()),
        )
    }

    suspend fun save(record: Record, input: CategoryInput) = sendRecord("categories", record, input)
    suspend fun save(record: Record, input: RecurringInput) = sendRecord("recurring", record, input)
    suspend fun save(record: Record, input: DebtInput) = sendRecord("debts", record, input)
    suspend fun save(debtId: String, record: Record, input: PaymentInput) = sendRecord("debts/$debtId/payments", record, input)
    suspend fun saveBudget(categoryId: String, limit: Long): Unit =
        write("PUT", "api/budgets/$categoryId", json.encodeToString(mapOf("limit" to limit)))
    suspend fun save(plan: SalaryPlan): Unit = write("PUT", "api/salary-plan", json.encodeToString(plan))

    /** Says that nothing was spent that day. Twice is the same as once. */
    suspend fun markQuiet(day: String) = write("POST", "api/streak", json.encodeToString(mapOf("date" to day)))

    suspend fun deleteCategory(id: String) = write("DELETE", "api/categories/$id")
    suspend fun deleteRecurring(id: String) = write("DELETE", "api/recurring/$id")
    suspend fun deleteDebt(id: String) = write("DELETE", "api/debts/$id")
    suspend fun deletePayment(debtId: String, id: String) = write("DELETE", "api/debts/$debtId/payments/$id")
    suspend fun deleteBudget(categoryId: String) = write("DELETE", "api/budgets/$categoryId")
    suspend fun deleteSalaryPlan() = write("DELETE", "api/salary-plan")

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

    /**
     * Adds the movements of a file. The ones already imported before are left as they are, so it can be
     * repeated after a lost connection. `onAdded` gets the ids of the new ones as they are saved.
     */
    suspend fun importRows(rows: List<ImportedRow>, onAdded: (List<String>) -> Unit) {
        for (part in rows.chunked(MAX_IMPORTED)) {
            val answer = send("api/import", json.encodeToString(mapOf("rows" to part)))
            if (!answer.isSuccessful) fail(answer)
            onAdded(json.decodeOrFail<Ids>(answer.text).ids)
        }
    }

    /** Takes back the ones an import just added. */
    suspend fun undoImport(ids: List<String>) {
        for (part in ids.chunked(MAX_IMPORTED)) write("POST", "api/import/undo", json.encodeToString(Ids(part)))
    }

    /** All the movements, as a CSV that spreadsheets open. */
    suspend fun export(): Exported = get("api/export")

    private suspend inline fun <reified T> sendRecord(path: String, record: Record, input: T) {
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

    private suspend inline fun <reified T> get(path: String, month: Month): T = get(path, mapOf("month" to month.key))

    private suspend inline fun <reified T> get(path: String, query: Map<String, String?> = emptyMap()): T {
        val answer = send(path, query = query)
        if (!answer.isSuccessful) fail(answer)
        return json.decodeOrFail(answer.text)
    }

    private suspend fun auth(path: String, body: Map<String, String>) = auth(path, json.encodeToString(body))

    private suspend fun auth(path: String, body: String): String {
        val answer = send("api/auth/$path", body)
        if (answer.isSuccessful) return answer.text
        val code = runCatching { json.decodeFromString<Problem>(answer.text).code }.getOrNull()
        if (answer.status == 401 && code !in messages) endSession()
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
        throw ApiException(told ?: "El servidor no respondió bien. Inténtalo de nuevo.", answer.status)
    }

    private fun endSession(): Nothing {
        cookies.clear()
        throw SignedOutException()
    }

    private suspend fun send(
        path: String,
        body: String? = null,
        query: Map<String, String?> = emptyMap(),
        method: String = if (body == null) "GET" else "POST",
    ): Answer {
        val url = server.newBuilder().addPathSegments(path)
        for ((name, value) in query) if (value != null) url.addQueryParameter(name, value)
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
                throw OfflineException()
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
    private class RecoveryCode(val code: String)

    @Serializable
    private class Scheduled(val made: Int)

    @Serializable
    private class Ids(val ids: List<String>)

    @Serializable
    private class Problem(val code: String? = null, val error: String? = null)
}
