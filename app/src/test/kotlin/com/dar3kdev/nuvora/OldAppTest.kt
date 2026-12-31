package com.dar3kdev.nuvora

import android.util.Base64
import com.dar3kdev.nuvora.data.Outbox
import com.dar3kdev.nuvora.design.Accent
import com.dar3kdev.nuvora.navigation.Section
import com.dar3kdev.nuvora.notices.ReminderSettings
import com.dar3kdev.nuvora.platform.AppLock
import com.dar3kdev.nuvora.platform.HomePart
import com.dar3kdev.nuvora.platform.IconLine
import com.dar3kdev.nuvora.platform.LogoLook
import com.dar3kdev.nuvora.platform.OLD_HASH
import com.dar3kdev.nuvora.platform.PocketLook
import com.dar3kdev.nuvora.platform.Preferences
import com.dar3kdev.nuvora.platform.SecureSessionStore
import com.dar3kdev.nuvora.platform.Shortcut
import com.dar3kdev.nuvora.platform.ThemeMode
import com.dar3kdev.nuvora.widgets.Topic
import com.dar3kdev.nuvora.widgets.WidgetSettings
import java.io.File
import java.security.Key
import java.security.MessageDigest
import java.security.Security
import javax.crypto.Cipher
import javax.crypto.spec.SecretKeySpec
import kotlinx.coroutines.runBlocking
import okhttp3.Cookie
import okhttp3.HttpUrl.Companion.toHttpUrl
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

private const val OLD_KEY = "AES/GCM/NoPadding:key_v1:keystoreUnauthenticated"

/** Updating from version 2.2.0, with its files written as it writes them. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = NuvoraApp::class)
class OldAppTest {
    private val app get() = RuntimeEnvironment.getApplication() as NuvoraApp
    private val store get() = app.getSharedPreferences("SecureStore", 0)

    @Before
    fun prepare() {
        phoneKeys.clear()
        phoneKeys[OLD_KEY] = SecretKeySpec(ByteArray(32) { it.toByte() }, "AES")
        Security.addProvider(FakeProvider())
    }

    @After fun takeKeyStore() = Security.removeProvider("AndroidKeyStore")

    /** As `AESEncryptor` and `SecureStoreModule` of expo-secure-store. */
    private fun keep(name: String, text: String, key: Key = phoneKeys.getValue(OLD_KEY)) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, key) }
        val bytes = cipher.doFinal(text.toByteArray())
        val item = JSONObject()
            .put("ct", Base64.encodeToString(bytes, Base64.NO_WRAP))
            .put("iv", Base64.encodeToString(cipher.iv, Base64.NO_WRAP))
            .put("tlen", 128).put("scheme", "aes").put("usesKeystoreSuffix", true)
            .put("keystoreAlias", "key_v1").put("requireAuthentication", false)
        store.edit().putString("key_v1-$name", item.toString()).commit()
    }

    private fun keepLock(more: String = """"failures":2,"blockedUntil":0""") {
        val salt = "1b4e28ba-2fa1-11d2-883f-0016d3cca427"
        val hash = MessageDigest.getInstance("SHA-256").digest("$salt:481526".toByteArray()).joinToString("") { "%02x".format(it) }
        keep("nuvora.lock", """{"userId":"ana","salt":"$salt","hash":"$hash","biometrics":true,"delay":5}""")
        keep("nuvora.lock-attempts", "{$more}")
    }

    @Test
    fun `keeps the PIN, and stores it better the first time it is typed`() = runBlocking {
        keepLock()
        OldApp(app).bring()
        assertFalse("SecureStore was left", store.contains("key_v1-nuvora.lock"))

        val lock = AppLock(app)
        assertTrue(lock.state.value.locked)
        assertTrue(lock.state.value.appliesTo("ana"))
        assertFalse(lock.state.value.appliesTo("luis"))
        assertEquals(2, lock.state.value.attempts.failures)
        assertFalse(lock.accepts("481527"))
        assertEquals(3, lock.state.value.attempts.failures)
        assertTrue(lock.accepts("481526"))

        val again = AppLock(app)
        assertFalse(again.state.value.settings!!.hash.startsWith(OLD_HASH))
        assertTrue(again.state.value.settings!!.biometrics)
        assertEquals(5, again.state.value.settings!!.delay)
        assertTrue(again.accepts("481526"))
    }

    @Test
    fun `does not forgive the PIN that was wrong too many times`() = runBlocking {
        keepLock(""""failures":10,"blockedUntil":1767000000000.5""")
        OldApp(app).bring()
        val lock = AppLock(app)
        assertTrue(lock.state.value.attempts.exhausted)
        assertFalse(lock.accepts("481526"))
    }

    @Test
    fun `stays closed when the lock cannot be read`() = runBlocking {
        keepLock()
        keep("nuvora.lock", "{}", SecretKeySpec(ByteArray(32), "AES"))
        OldApp(app).bring()
        val lock = AppLock(app)
        assertTrue(lock.state.value.locked)
        assertTrue(lock.state.value.appliesTo("ana"))
        assertFalse(lock.accepts("481526"))
    }

    @Test
    fun `tries again when the new safe does not work`() {
        keepLock()
        keep("nuvora_cookie", """{"a":{"value":"b","expires":null}}""")
        Security.removeProvider("AndroidKeyStore")
        OldApp(app).bring()
        assertTrue(store.contains("key_v1-nuvora.lock"))
        assertTrue(store.contains("key_v1-nuvora_cookie"))
    }

    private val day = "2099-06-03T10:20:30.123Z"
    private val token = "Zk3b.x9/7+Q=="

    private fun session() = SecureSessionStore(app).read().map { Cookie.parse("https://nuvora.expo.app".toHttpUrl(), it)!! }

    @Test
    fun `stays signed in`() {
        keep("nuvora_cookie", """{"__Secure-better-auth.session_token":{"value":"$token","expires":"$day"},"odd":{"value":"1","expires":"mañana"}}""")
        OldApp(app).bring()
        val cookie = session().first()
        assertEquals("__Secure-better-auth.session_token", cookie.name)
        assertEquals(token, cookie.value)
        assertEquals(java.time.Instant.parse(day).epochSecond, cookie.expiresAt / 1000)
        assertTrue(cookie.secure && cookie.httpOnly)
        assertEquals(listOf(cookie.name, "odd"), session().map { it.name })
    }

    @Test
    fun `puts together a session that was cut in pieces`() {
        val text = """{"token":{"value":"${"x".repeat(3000)}","expires":"$day"}}"""
        val pieces = text.chunked(1800)
        keep("nuvora_cookie", "ba-chunks:${pieces.size}:1")
        pieces.forEachIndexed { index, piece -> keep("nuvora_cookie.1.$index", piece) }
        OldApp(app).bring()
        assertEquals(3000, session().single().value.length)
    }

    @Test
    fun `uses the pieces from before when the last ones were not finished`() {
        keep("nuvora_cookie", "ba-chunks:3:0:2")
        keep("nuvora_cookie.0.0", "{\"token\"")
        keep("nuvora_cookie.0.1", "")
        keep("nuvora_cookie.1.0", """{"token":{"val""")
        keep("nuvora_cookie.1.1", """ue":"abc","expires":null}}""")
        OldApp(app).bring()
        assertEquals("abc", session().single().value)
    }

    @Test
    fun `keeps how the app looks, the reminders and the widgets`() {
        keep(
            "nuvora.preferences",
            """{"mode":"dark","accent":"teal","logo":"owl","iconLine":"thick","hideAmounts":true,"hiddenSections":["salary"],
            "sectionOrder":["recent","budgets"],"shortcuts":["search","transfer","nuevo"],"pureBlack":true,"homeTitle":"Mis cuentas","startTab":"Pockets",
            "welcomeSeen":true,"guideHidden":true,"announceUpdates":false,"remindersOffered":true,"summarySeen":"2026-11","lastAccountId":"a1",
            "usualAccountId":"a2","categoryOrder":"name","keepAdding":true,"pocketLooks":{"0b9f3c1d":{"color":"pink","icon":"rocket"}}}""",
        )
        keep("nuvora.reminders", """{"userId":"ana","payments":true,"daily":20,"times":3,"budgets":true}""")
        keep("nuvora.budget-warnings", """{"2026-12:0b9f3c1d:near":1767000000000}""")
        keep("nuvora.widgets", """{"userId":"ana","shown":["balance","favorites"],"favoritePocketIds":["p1"]}""")
        OldApp(app).bring()

        val now = app.preferences.now.value
        assertEquals(
            Preferences(
                mode = ThemeMode.Dark, accent = Accent.Teal, pureBlack = true, logo = LogoLook.Owl, iconLine = IconLine.Thick,
                hideAmounts = true, hiddenParts = setOf(HomePart.Salary),
                partOrder = listOf(HomePart.Streak, HomePart.Shortcuts, HomePart.Recent, HomePart.Budgets),
                shortcuts = listOf(Shortcut.Search, Shortcut.Transfer), homeTitle = "Mis cuentas", startSection = Section.Pockets.ordinal,
                welcomeSeen = true, guideHidden = true, remindersOffered = true, announceUpdates = false, summarySeen = "2026-11",
                lastAccountId = "a1", usualAccountId = "a2", categoriesByName = true, keepAdding = true,
                pocketLooks = mapOf("0b9f3c1d" to PocketLook(Accent.Pink, "rocket")),
            ),
            now,
        )
        assertEquals("rocket", now.lookOf("0b9f3c1d-7c1e-4a55-9d0e-1f2a3b4c5d6e").icon)
        assertEquals(ReminderSettings("ana", 20, 3, payments = true, budgets = true, monthEnd = false), app.reminders.now.value)
        assertEquals(mapOf("2026-12:0b9f3c1d:near" to 1767000000000), app.toldBudgets.now.value)
        assertEquals(WidgetSettings("ana", setOf(Topic.Balance, Topic.Favorites), setOf("p1")), app.widgets.now.value)
        assertTrue(store.all.isEmpty())
    }

    private val expense = """{"id":"m1","path":"/api/transactions","title":"Mercado","amount":-48210,"date":"2026-12-28",
        "body":{"type":"expense","amount":48210,"accountId":"a1","categoryId":"c1","date":"2026-12-28","note":"Tienda","id":"m1"}}"""
    private val transfer = """{"id":"t1","path":"/api/transfers","title":"Entre cuentas","amount":90000,"date":"2026-12-28","problem":"No alcanza.",
        "body":{"fromAccountId":"a1","toAccountId":"a2","amount":90000,"date":"2026-12-28","note":"","id":"t1"}}"""

    @Test
    fun `sends later what was waiting without a connection`() = runBlocking {
        val old = File(app.filesDir, "nuvora-outbox-ana.json").apply { writeText("[$expense,$transfer]") }
        OldApp(app).bring()
        OldApp(app).bring()
        val items = Outbox(app.files) {}.apply { open("ana") }.items.value
        assertEquals(listOf("m1", "t1"), items.map { it.id })
        assertEquals(48210L, items[0].transaction!!.amount)
        assertEquals("Tienda", items[0].transaction!!.note)
        assertEquals("a2", items[1].transfer!!.toAccountId)
        assertEquals("No alcanza.", items[1].problem)
        assertFalse(old.exists())
    }

    @Test
    fun `does not delete the movements that it cannot understand`() = runBlocking {
        val old = File(app.filesDir, "nuvora-outbox-ana.json").apply { writeText("[{\"id\":\"m1\"}]") }
        OldApp(app).bring()
        assertTrue(old.exists())
        assertTrue(Outbox(app.files) {}.apply { open("ana") }.items.value.isEmpty())
    }

    @Test
    fun `finds the widgets that are already on the phone`() {
        for (name in listOf("Balance", "Payments", "Salary", "Expenses", "Goals", "Favorites", "Actions"))
            assertNotNull(Class.forName("com.dar3kdev.nuvora.Nuvora${name}Provider"))
    }

    @Test
    fun `does nothing on a new phone`() {
        OldApp(app).bring()
        assertNull(AppLock(app).state.value.settings)
        assertTrue(session().isEmpty())
        assertEquals(Preferences(), app.preferences.now.value)
    }
}
