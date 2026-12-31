package com.dar3kdev.nuvora.data

import com.dar3kdev.nuvora.domain.Month
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlinx.coroutines.runBlocking
import mockwebserver3.MockResponse
import mockwebserver3.MockWebServer

class MemoryStore(private var saved: List<String> = emptyList()) : SessionStore {
    override fun read() = saved
    override fun write(cookies: List<String>) {
        saved = cookies
    }
}

class NuvoraApiTest {
    private val server = MockWebServer()
    private val store = MemoryStore()
    private val api by lazy { NuvoraApi(server.url("/").toString(), store) }

    @BeforeTest fun start() = server.start()
    @AfterTest fun stop() = server.close()

    private fun answer(body: String, code: Int = 200, cookie: String? = null) = server.enqueue(
        MockResponse.Builder().code(code).body(body)
            .apply { if (cookie != null) addHeader("Set-Cookie", cookie) }.build(),
    )

    @Test
    fun `keeps the session and sends it with everything`() = runBlocking {
        answer("{}", cookie = "s.session_token=abc.d%2Fe; Path=/; HttpOnly; Max-Age=600")
        answer("[]")
        api.signIn(" ana ", "clave-de-prueba")
        val signIn = server.takeRequest()
        assertEquals("/api/auth/sign-in/username", signIn.target)
        assertEquals("""{"username":"ana","password":"clave-de-prueba"}""", signIn.body?.utf8())
        assertEquals("application/json", signIn.headers["Content-Type"])
        // Another opening of the app.
        NuvoraApi(server.url("/").toString(), store).accounts()
        assertEquals("s.session_token=abc.d%2Fe", server.takeRequest().headers["Cookie"])
    }

    @Test
    fun `without a session it asks to sign in again`() = runBlocking<Unit> {
        answer("{}", cookie = "s=1; Path=/; Max-Age=600")
        api.signIn("ana", "x")
        answer("""{"error":"Tu sesión terminó."}""", 401)
        assertFailsWith<SignedOutException> { api.summary(Month("2026-12")) }
        assertEquals(false, api.hasSession)
        answer("null")
        assertFailsWith<SignedOutException> { api.user() }
    }

    @Test
    fun `tells what went wrong`() = runBlocking {
        answer("""{"code":"INVALID_USERNAME_OR_PASSWORD"}""", 401)
        val wrong = assertFailsWith<ApiException> { api.signIn("ana", "x") }
        assertEquals("El usuario o la contraseña no coinciden.", wrong.message)
        answer("""{"error":"Elige una cuenta."}""", 400)
        val refused = assertFailsWith<ApiException> { api.deleteAccount("1") }
        assertEquals("Elige una cuenta.", refused.message)
        answer("<html>")
        assertFailsWith<ApiException> { api.accounts() }
        server.close()
        val offline = assertFailsWith<ApiException> { api.accounts() }
        assertEquals("No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.", offline.message)
    }
}
