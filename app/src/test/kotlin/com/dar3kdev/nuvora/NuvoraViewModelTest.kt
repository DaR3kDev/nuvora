package com.dar3kdev.nuvora

import android.os.Looper
import androidx.lifecycle.ViewModelStore
import com.dar3kdev.nuvora.data.Record
import com.dar3kdev.nuvora.data.Waiting
import com.dar3kdev.nuvora.domain.Month
import com.dar3kdev.nuvora.domain.MovementType
import com.dar3kdev.nuvora.domain.TransactionInput
import com.dar3kdev.nuvora.feature.movements.MovementsViewModel
import java.io.File
import java.time.Duration
import java.time.LocalDate
import java.util.concurrent.CountDownLatch
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowSystemClock

private const val SUMMARY = "GET /api/summary"
private const val CREATE = "POST /api/transactions"
private const val SESSION_OVER = """{"error":"Tu sesión terminó."}"""

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], application = FakeServerApp::class)
class NuvoraViewModelTest {
    private val app = RuntimeEnvironment.getApplication() as FakeServerApp
    private val server = app.server
    private val folder = File(app.filesDir, "nuvora")
    private val lastSeen = File(folder, "last-seen.json")
    private var store = ViewModelStore()
    private var model = open()

    @After
    fun stop() {
        store.clear()
        server.close()
    }

    private fun open() = NuvoraViewModel(app).also { store.put("model", it) }

    /** Android closed the app and it opens again. */
    private fun reopen() {
        store.clear()
        store = ViewModelStore()
        app.open()
        model = open()
    }

    private fun until(what: String, done: State.() -> Boolean) {
        val limit = System.nanoTime() + 10_000_000_000
        while (true) {
            shadowOf(Looper.getMainLooper()).idle()
            if (model.state.value.done()) return
            if (System.nanoTime() > limit) throw AssertionError("Never happened: $what. ${model.state.value}")
            Thread.sleep(2)
        }
    }

    /** Also until it is on the disk. */
    private fun untilLoaded() = until("loaded") { book != null && !loading && !saving && !sending && lastSeen.exists() }

    private fun signIn(person: String = "ana") {
        server.person = person
        model.signIn(person, "clave-de-prueba")
        untilLoaded()
    }

    /** Why the last form could not save. */
    private var refused: String? = null

    private fun create(id: String): () -> Boolean {
        var saved = false
        val form = MovementsViewModel(model.link, model::sendOrKeep)
        val input = TransactionInput(MovementType.Expense, 1_000, "c", "a", "2026-12-30", "")
        form.save(Record(id, isNew = true), input, "Mercado") { saved = true }
        until("saved $id") { !form.state.value.saving }
        refused = form.state.value.saveError
        return { saved }
    }

    private fun waiting() = model.state.value.waiting.map(Waiting::id)

    @Test
    fun `signing in loads the month`() {
        assertFalse(model.state.value.signedIn)
        signIn()
        val state = model.state.value
        assertTrue(state.signedIn)
        assertEquals("ana", state.user?.id)
        assertEquals(50_000L, state.book?.summary?.balance)
        assertFalse(state.offline)
    }

    @Test
    fun `a wrong password says so and stays out`() {
        server.answers["POST /api/auth/sign-in/username"] = 401 to """{"code":"INVALID_USERNAME_OR_PASSWORD"}"""
        model.signIn("ana", "x")
        until("refused") { saveError != null && !saving }
        assertEquals("El usuario o la contraseña no coinciden.", model.state.value.saveError)
        assertFalse(model.state.value.signedIn)
        assertEquals(0, server.timesAsked(SUMMARY))
    }

    @Test
    fun `a new person gets their recovery code, or knows that it is missing`() {
        model.signUp("ana", "clave-de-prueba")
        untilLoaded()
        assertEquals("UNO-DOS", model.state.value.code)
        model.codeKept()
        assertNull(model.state.value.code)

        model.signOut()
        until("out") { !signedIn && !saving }
        server.answers["POST /api/auth/recovery-code"] = 500 to "{}"
        model.signUp("luis", "clave-de-prueba")
        untilLoaded()
        assertNull(model.state.value.code)
        assertTrue(model.state.value.notice!!.contains("falta tu código"))
    }

    @Test
    fun `the recovery code comes back until the person keeps it`() {
        model.signUp("ana", "clave-de-prueba")
        untilLoaded()
        assertFalse(folder.listFiles()!!.any { "UNO-DOS" in it.readText() })
        reopen()
        until("the code") { code == "UNO-DOS" }
        model.codeKept()
        until("forgotten") { !File(folder, "recovery-code").exists() }
        reopen()
        until("last seen") { book != null }
        assertNull(model.state.value.code)

        model.createCode("clave-de-prueba")
        until("another") { code != null && !saving }
        model.signOut()
        until("out") { !signedIn && !saving }
        until("nothing left") { !File(folder, "recovery-code").exists() }
    }

    @Test
    fun `what fails late is not of the next form`() {
        signIn()
        val route = "DELETE /api/transactions/t"
        val answer = CountDownLatch(1)
        server.held[route] = answer
        server.answers[route] = 409 to """{"error":"No se puede."}"""
        model.write("Listo", {}) { deleteTransaction("t") }
        until("saving") { saving }
        model.leaveForm()
        answer.countDown()
        until("answered") { !saving }
        assertNull(model.state.value.saveError)
        assertEquals("Lo último no se completó. No se puede.", model.state.value.notice)

        model.write("Listo", {}) { deleteTransaction("t") }
        until("answered here") { saveError != null && !saving }
        assertEquals("No se puede.", model.state.value.saveError)
    }

    @Test
    fun `an import that stops halfway can be finished or undone later`() {
        signIn()
        val draft = model.draftFor(1)
        draft.added = listOf("1")
        assertTrue(model.draftFor(2) === draft)
        model.undoImport()
        until("undone") { !saving }
        assertFalse(model.draftFor(3) === draft)

        val left = model.draftFor(4).apply { added = listOf("2") }
        model.signOut()
        until("out") { !signedIn && !saving }
        assertFalse(model.draftFor(4) === left)
    }

    @Test
    fun `opens with what was last seen when there is no connection`() {
        signIn()
        server.plugged = false
        reopen()
        assertNull(model.state.value.book)
        until("last seen") { book != null }
        assertEquals("ana", model.state.value.user?.id)
        model.refresh()
        until("offline") { offline && !loading }
        assertEquals(50_000L, model.state.value.book?.summary?.balance)
        // It is not an error: there is something to see.
        assertNull(model.state.value.loadError)
    }

    @Test
    fun `what was just read is not asked for again`() {
        signIn()
        val times = server.timesAsked(SUMMARY)
        model.refresh()
        until("quiet") { !loading }
        assertEquals(times, server.timesAsked(SUMMARY))
        ShadowSystemClock.advanceBy(Duration.ofMinutes(2))
        until("read again") {
            // It does nothing while the previous one ends, nor after reading.
            model.refresh()
            !loading && server.timesAsked(SUMMARY) > times
        }
        assertEquals(times + 1, server.timesAsked(SUMMARY))
    }

    /** The app comes back after a while. */
    private fun comeBack(day: LocalDate) {
        app.day = day
        val before = model.state.value.book
        ShadowSystemClock.advanceBy(Duration.ofHours(12))
        until("read again") {
            // It does nothing while the previous one ends, nor after reading.
            model.refresh()
            book !== before && !loading
        }
    }

    private fun month() = model.state.value.book?.month?.key

    @Test
    fun `a new month shows up by itself, unless another one was chosen`() {
        app.day = LocalDate.of(2026, 12, 31)
        signIn()
        assertEquals("2026-12", month())
        comeBack(LocalDate.of(2027, 1, 1))
        assertEquals("2027-01", month())

        model.load(Month("2026-11"))
        until("the chosen one") { book?.month?.key == "2026-11" && !loading }
        comeBack(LocalDate.of(2027, 1, 2))
        assertEquals("2026-11", month())

        model.load(Month("2027-01"))
        until("back to today") { book?.month?.key == "2027-01" && !loading }
        comeBack(LocalDate.of(2027, 2, 1))
        assertEquals("2027-02", month())
    }

    @Test
    fun `without a connection a movement waits on the phone, and is sent once`() {
        signIn()
        server.plugged = false
        assertTrue(create("m1")())
        assertEquals("Guardado en este teléfono, por enviar", model.state.value.notice)
        until("waiting") { waiting.isNotEmpty() && !loading && !sending }

        reopen()
        until("kept") { waiting.isNotEmpty() }
        assertEquals(listOf("m1"), waiting())
        server.plugged = true
        model.refresh()
        until("sent") { waiting.isEmpty() && !sending && !loading }
        assertEquals(1, server.timesAsked(CREATE))
        assertTrue(server.bodies.single { it.startsWith(CREATE) }.contains("\"id\":\"m1\""))
        reopen()
        untilLoaded()
        assertTrue(waiting().isEmpty())
    }

    @Test
    fun `when it cannot be kept either, the form stays open`() {
        signIn()
        server.plugged = false
        // The disk does not let it write there.
        folder.deleteRecursively()
        folder.writeText("")
        assertFalse(create("m1")())
        assertNotNull(refused)
        assertTrue(waiting().isEmpty())
    }

    @Test
    fun `what the server refuses waits for the person, who can discard it`() {
        signIn()
        server.plugged = false
        create("m1")
        until("offline") { offline && !loading && !sending }
        server.answers[CREATE] = 409 to """{"error":"La cuenta está archivada."}"""
        server.plugged = true
        model.sendWaiting()
        until("refused") { waiting.singleOrNull()?.problem != null && !sending }
        assertEquals("La cuenta está archivada.", model.state.value.waiting.single().problem)
        model.sendWaiting()
        until("quiet") { !sending }
        assertEquals(1, server.timesAsked(CREATE))

        model.discard("m1")
        until("discarded") { waiting.isEmpty() }
        reopen()
        until("last seen") { book != null }
        assertTrue(waiting().isEmpty())
    }

    @Test
    fun `when the session ends it leaves, and keeps what was not sent`() {
        signIn()
        server.plugged = false
        create("m1")
        until("offline") { offline && !loading && !sending }
        server.plugged = true
        server.answers["GET /api/auth/get-session"] = 200 to "null"
        server.answers[SUMMARY] = 401 to SESSION_OVER
        server.answers[CREATE] = 401 to SESSION_OVER
        model.reload()
        until("out") { !signedIn && !loading && !lastSeen.exists() }
        assertEquals("Tu sesión terminó. Vuelve a entrar.", model.state.value.saveError)
        assertNull(model.state.value.book)
        assertTrue(waiting().isEmpty())

        server.answers.clear()
        signIn()
        until("sent") { waiting.isEmpty() && !sending && server.bodies.count { it.contains("\"m1\"") } >= 1 }
    }

    @Test
    fun `nobody sees what belongs to the person before`() {
        signIn("ana")
        runBlocking { app.answers.get(Questions.recurring) }
        val answers = File(app.filesDir, "nuvora-answers")
        assertTrue(File(answers, "recurring.json").exists())
        server.plugged = false
        create("m1")
        until("offline") { offline && !loading && !sending }
        model.signOut()
        until("out") { !signedIn && !saving && !lastSeen.exists() && !File(answers, "recurring.json").exists() }

        server.plugged = true
        signIn("luis")
        assertEquals("luis", model.state.value.user?.id)
        assertTrue(waiting().isEmpty())
        assertNull(app.answers.known(Questions.recurring.key))
        assertEquals(0, server.timesAsked(CREATE))
    }

    @Test
    fun `what was last seen cannot be read out of the app`() {
        signIn()
        // On Windows it cannot be read in the instant in which it takes its place.
        var kept = ""
        until("read") { runCatching { kept = lastSeen.readText() }.isSuccess }
        assertFalse(kept, "ana" in kept || "50000" in kept || "{" in kept)
    }

    @Test
    fun `tells when the server did not hear that the session ended`() {
        signIn()
        server.plugged = false
        model.signOut()
        until("out") { !signedIn && !saving }
        assertTrue(model.state.value.saveError!!.contains("Dispositivos"))
        server.plugged = true
        signIn()
        model.signOut()
        until("out") { !signedIn && !saving }
        assertNull(model.state.value.saveError)
    }

    @Test
    fun `deleting the user leaves nothing on the phone`() {
        signIn()
        server.plugged = false
        create("m1")
        until("offline") { offline && !loading && !sending }
        server.plugged = true
        server.answers[CREATE] = 503 to "{}"
        model.deleteUser("clave-de-prueba")
        until("out") { !signedIn && !saving && folder.list().orEmpty().isEmpty() }
        assertEquals("Cuenta eliminada, con todo lo que registraste", model.state.value.notice)
    }
}
