package com.dar3kdev.nuvora

import android.content.Context
import android.util.Base64
import androidx.work.WorkManager
import com.dar3kdev.nuvora.data.Waiting
import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.domain.TransferInput
import com.dar3kdev.nuvora.navigation.Section
import com.dar3kdev.nuvora.notices.ReminderSettings
import com.dar3kdev.nuvora.platform.Attempts
import com.dar3kdev.nuvora.platform.HomePart
import com.dar3kdev.nuvora.platform.LockSettings
import com.dar3kdev.nuvora.platform.OLD_HASH
import com.dar3kdev.nuvora.platform.PocketLook
import com.dar3kdev.nuvora.platform.Preferences
import com.dar3kdev.nuvora.platform.SecureSessionStore
import com.dar3kdev.nuvora.widgets.Topic
import com.dar3kdev.nuvora.widgets.WidgetSettings
import java.io.File
import java.io.IOException
import java.security.GeneralSecurityException
import java.security.KeyStore
import java.security.ProviderException
import java.time.DateTimeException
import java.time.Instant
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.longOrNull

private const val STORE = "SecureStore"
private const val PREFIX = "nuvora-outbox-"

/**
 * What the app before version 3 left on the phone. It was made with Expo and this one takes its
 * place, so who updates stays signed in and loses nothing. It is brought once and then deleted: if
 * the phone turns off halfway, the next opening does it again.
 */
class OldApp(private val app: NuvoraApp) {
    private val json = Json { ignoreUnknownKeys = true }
    private val store = app.getSharedPreferences(STORE, Context.MODE_PRIVATE)

    fun bring() {
        bringWaiting()
        if (store.all.isEmpty()) return
        // Its tasks ask for code that is no longer here.
        WorkManager.getInstance(app).cancelAllWork()
        // The lock goes first: nothing else may open the app without it.
        val done = try {
            bringLock()
            bringSession()
            true
        } catch (_: GeneralSecurityException) {
            false
        } catch (_: ProviderException) {
            // The secure storage of the phone does not answer. The next opening tries again.
            false
        }
        bringPreferences()
        bringReminders()
        bringWidgets()
        File(app.cacheDir, "nuvora-data.json").delete()
        File(app.filesDir, "rabbit").deleteRecursively()
        // Only when all of it is on the disk.
        val saved = listOf("lock", "session", "preferences").all {
            app.getSharedPreferences(it, Context.MODE_PRIVATE).edit().commit()
        }
        if (done && saved) app.deleteSharedPreferences(STORE)
    }

    @Serializable
    private class Encrypted(val ct: String, val iv: String, val tlen: Int, val usesKeystoreSuffix: Boolean = false)

    /** As `expo-secure-store` writes it. Fails when it is there but cannot be read. */
    @Throws(GeneralSecurityException::class)
    private fun read(name: String): String? {
        val saved = store.getString("key_v1-$name", null) ?: store.getString(name, null) ?: return null
        try {
            val item = json.decodeFromString<Encrypted>(saved)
            val keys = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
            val alias = "$AES:key_v1" + if (item.usesKeystoreSuffix) ":keystoreUnauthenticated" else ""
            val key = keys.getKey(alias, null) ?: throw GeneralSecurityException("Its key is gone")
            val cipher = Cipher.getInstance(AES)
            cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(item.tlen, Base64.decode(item.iv, Base64.DEFAULT)))
            return String(cipher.doFinal(Base64.decode(item.ct, Base64.DEFAULT)))
        } catch (reason: IllegalArgumentException) {
            throw GeneralSecurityException(reason)
        } catch (reason: IOException) {
            throw GeneralSecurityException(reason)
        } catch (reason: ProviderException) {
            throw GeneralSecurityException(reason)
        }
    }

    /** What is not worth stopping for. */
    private fun readObject(name: String): JsonObject? = try {
        read(name)?.let { json.parseToJsonElement(it).jsonObject }
    } catch (_: GeneralSecurityException) {
        null
    } catch (_: IllegalArgumentException) {
        null
    }

    private fun bringLock() {
        // Damaged settings must not open the app: no PIN matches these.
        if (listOf("key_v1-nuvora.lock", "nuvora.lock").none(store::contains)) return
        val old = readObject("nuvora.lock")
        val hash = old?.text("hash")
        val settings = if (old == null || hash == null) LockSettings(userId = null) else LockSettings(
            old.text("userId"), old.text("salt").orEmpty(), OLD_HASH + hash,
            old.flag("biometrics") == true, old.number("delay")?.toInt() ?: 0,
        )
        val attempts = readObject("nuvora.lock-attempts")
        app.lock.adopt(settings, Attempts(attempts?.number("failures")?.toInt() ?: 0, attempts?.number("blockedUntil") ?: 0))
    }

    /** The cookies of the server, by name. A long text was cut in pieces. */
    private fun bringSession() {
        val text = try {
            readPieces("nuvora_cookie")
        } catch (_: GeneralSecurityException) {
            // They sign in again.
            null
        } ?: return
        val cookies = try {
            json.parseToJsonElement(text).jsonObject
        } catch (_: IllegalArgumentException) {
            return
        }
        val format = DateTimeFormatter.RFC_1123_DATE_TIME.withZone(ZoneOffset.UTC)
        val brought = cookies.mapNotNull { (name, cookie) ->
            val value = (cookie as? JsonObject)?.text("value") ?: return@mapNotNull null
            val expires = try {
                cookie.text("expires")?.let { "; expires=${format.format(Instant.parse(it))}" }.orEmpty()
            } catch (_: DateTimeException) {
                ""
            }
            "$name=$value$expires; path=/; secure; httponly"
        }
        if (brought.isNotEmpty()) SecureSessionStore(app).write(brought)
    }

    /** `ba-chunks:<pieces>:<turn>:<pieces of the other turn>`, as `@better-auth/expo` cuts it. */
    private fun readPieces(name: String): String? {
        val text = read(name) ?: return null
        if (!text.startsWith(PIECES)) return text
        val parts = text.removePrefix(PIECES).split(':').map(String::toIntOrNull)
        fun join(count: Int?, turn: Int?): String? {
            val prefix = if (turn == null) name else "$name.$turn"
            return (0 until (count ?: return null)).map { read("$prefix.$it")?.ifEmpty { null } ?: return null }.joinToString("")
        }
        val turn = parts.getOrNull(1)
        return join(parts[0], turn) ?: turn?.let { join(parts.getOrNull(2), 1 - it) }
    }

    private fun bringPreferences() {
        val old = readObject("nuvora.preferences") ?: return
        val order = old.names<HomePart>("sectionOrder").orEmpty()
        app.preferences.change {
            Preferences(
                mode = old.name("mode") ?: mode,
                accent = old.name("accent") ?: accent,
                pureBlack = old.flag("pureBlack") ?: pureBlack,
                logo = old.name("logo") ?: logo,
                iconLine = old.name("iconLine") ?: iconLine,
                hideAmounts = old.flag("hideAmounts") ?: hideAmounts,
                hiddenParts = old.names<HomePart>("hiddenSections")?.toSet() ?: hiddenParts,
                // These two were newer than the oldest orders, and go first in them.
                partOrder = listOf(HomePart.Streak, HomePart.Shortcuts).filterNot(order::contains) + order,
                shortcuts = old.names("shortcuts") ?: shortcuts,
                homeTitle = old.text("homeTitle") ?: homeTitle,
                startSection = when (old.text("startTab")) {
                    "Transactions" -> Section.Movements
                    "Pockets" -> Section.Pockets
                    "Accounts" -> Section.Accounts
                    else -> Section.Home
                }.ordinal,
                welcomeSeen = old.flag("welcomeSeen") ?: welcomeSeen,
                guideHidden = old.flag("guideHidden") ?: guideHidden,
                remindersOffered = old.flag("remindersOffered") ?: remindersOffered,
                announceUpdates = old.flag("announceUpdates") ?: announceUpdates,
                summarySeen = old.text("summarySeen") ?: summarySeen,
                lastAccountId = old.text("lastAccountId") ?: lastAccountId,
                usualAccountId = old.text("usualAccountId") ?: usualAccountId,
                categoriesByName = old.text("categoryOrder") == "name",
                keepAdding = old.flag("keepAdding") ?: keepAdding,
                pocketLooks = (old["pocketLooks"] as? JsonObject).orEmpty().mapNotNull { (id, look) ->
                    (look as? JsonObject)?.let { id to PocketLook(it.name("color"), it.text("icon")) }
                }.toMap(),
            )
        }
    }

    private fun bringReminders() {
        val old = readObject("nuvora.reminders") ?: return
        app.reminders.set(
            ReminderSettings(
                old.text("userId") ?: return, old.number("daily")?.toInt(), old.number("times")?.toInt() ?: 1,
                old.flag("payments") == true, old.flag("budgets") == true, old.flag("monthEnd") == true,
            ),
        )
        val told = readObject("nuvora.budget-warnings").orEmpty()
        app.toldBudgets.set(told.mapNotNull { (key, at) -> (at as? JsonPrimitive)?.longOrNull?.let { key to it } }.toMap())
    }

    private fun bringWidgets() {
        val old = readObject("nuvora.widgets") ?: return
        app.widgets.set(
            WidgetSettings(
                old.text("userId") ?: return, old.names<Topic>("shown").orEmpty().toSet(),
                (old["favoritePocketIds"] as? JsonArray).orEmpty().mapNotNull(JsonElement::text).toSet(),
            ),
        )
    }

    @Serializable
    private class OldWaiting(val id: String, val path: String, val body: JsonObject, val title: String, val problem: String? = null)

    /** The movements that were never sent. What cannot be understood stays where it is. */
    private fun bringWaiting() {
        val old = app.filesDir.listFiles { file -> file.name.startsWith(PREFIX) && file.name.endsWith(".json") }.orEmpty()
        for (file in old) {
            try {
                val items = json.decodeFromString<List<OldWaiting>>(file.readText()).map {
                    when (it.path) {
                        "/api/transactions" -> Waiting(it.id, it.title, json.decodeFromJsonElement<TransactionInput>(it.body), problem = it.problem)
                        "/api/transfers" -> Waiting(it.id, it.title, transfer = json.decodeFromJsonElement<TransferInput>(it.body), problem = it.problem)
                        else -> throw IllegalArgumentException(it.path)
                    }
                }
                val name = "outbox-${file.name.removePrefix(PREFIX)}"
                val here = app.files.read(name)?.let { json.decodeFromString<List<Waiting>>(it) }.orEmpty()
                app.files.write(name, json.encodeToString((items + here).distinctBy(Waiting::id)))
                file.delete()
            } catch (_: IOException) {
                // Without space: the next opening tries again.
            } catch (_: IllegalArgumentException) {
                // Not deleted, in case a later version knows how to read it.
            }
        }
    }

    private companion object {
        const val AES = "AES/GCM/NoPadding"
        const val PIECES = "ba-chunks:"
    }
}

private fun JsonElement.text() = (this as? JsonPrimitive)?.contentOrNull
private fun JsonObject.text(name: String) = get(name)?.text()
private fun JsonObject.flag(name: String) = (get(name) as? JsonPrimitive)?.booleanOrNull

/** JavaScript has only one kind of number: some may be written with decimals. */
private fun JsonObject.number(name: String) = text(name)?.toDoubleOrNull()?.toLong()

/** They have the same names, but these begin with a capital letter. */
private inline fun <reified T : Enum<T>> JsonObject.name(name: String): T? =
    text(name)?.let { text -> enumValues<T>().find { it.name.equals(text, ignoreCase = true) } }

private inline fun <reified T : Enum<T>> JsonObject.names(name: String): List<T>? =
    (get(name) as? JsonArray)?.mapNotNull { one -> enumValues<T>().find { it.name.equals(one.text(), ignoreCase = true) } }
