package com.dar3kdev.nuvora

import com.dar3kdev.nuvora.data.NuvoraApi
import com.dar3kdev.nuvora.data.SessionStore
import java.security.Security
import java.time.LocalDate
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import mockwebserver3.Dispatcher
import mockwebserver3.MockResponse
import mockwebserver3.MockWebServer
import mockwebserver3.RecordedRequest
import mockwebserver3.SocketEffect

private const val SUMMARY =
    """{"balance":50000,"reserved":0,"accountCount":1,"income":0,"expense":0,"expensesByCategory":[]}"""

/** Answers as nuvora-api does, with what each test says. */
class FakeServer : AutoCloseable {
    private val server = MockWebServer()

    /** By its method and path, what it answers other than usual. */
    val answers = ConcurrentHashMap<String, Pair<Int, String>>()

    /** What does not answer until the test lets it. */
    val held = ConcurrentHashMap<String, CountDownLatch>()

    /** What it was asked, such as "GET /api/accounts". */
    val asked = CopyOnWriteArrayList<String>()
    val bodies = CopyOnWriteArrayList<String>()

    /** Who signs in. */
    @Volatile var person = "ana"
    @Volatile var plugged = true
    val address: String get() = "${server.url("/")}"

    init {
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                if (!plugged) return MockResponse.Builder().onResponseStart(SocketEffect.CloseSocket()).build()
                val route = "${request.method} ${request.url.encodedPath}"
                asked += route
                request.body?.let { bodies += "$route ${it.utf8()}" }
                held[route]?.await(10, TimeUnit.SECONDS)
                val (code, body) = answers[route] ?: (200 to usual(route))
                return MockResponse.Builder().code(code).body(body).apply {
                    if (code == 200 && "/sign-" in route) addHeader("Set-Cookie", "session=$person; Path=/; Max-Age=600")
                }.build()
            }
        }
        server.start()
    }

    private fun usual(route: String) = when (route) {
        "GET /api/auth/get-session" -> """{"user":{"id":"$person","name":"$person"}}"""
        "GET /api/summary" -> SUMMARY
        "POST /api/pocket-schedule" -> """{"made":0}"""
        "POST /api/auth/recovery-code" -> """{"code":"UNO-DOS"}"""
        else -> if (route.startsWith("GET")) "[]" else "{}"
    }

    fun timesAsked(route: String) = asked.count { it == route }

    override fun close() = server.close()
}

/** The app with that server, and the session only in memory. */
class FakeServerApp : NuvoraApp() {
    val server by lazy(::FakeServer)
    private var cookies = emptyList<String>()
    var day: LocalDate = LocalDate.now()
    override fun today() = day

    init {
        Security.addProvider(FakeProvider())
    }

    /** Another opening of the app has another one. */
    override val api get() = opened ?: open()
    private var opened: NuvoraApi? = null

    fun open() = NuvoraApi(server.address, object : SessionStore {
        override fun read() = cookies
        override fun write(cookies: List<String>) {
            this@FakeServerApp.cookies = cookies
        }
    }).also { opened = it }
}
