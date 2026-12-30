package com.dar3kdev.nuvora.core

import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.HttpUrl

/** Where the session is kept between one opening and the next. */
interface SessionStore {
    fun read(): List<String>
    fun write(cookies: List<String>)
}

/** The cookies of the server, which are the session. Each one only goes back to where it came from. */
internal class SessionCookies(private val store: SessionStore, private val server: HttpUrl) : CookieJar {
    private val cookies = store.read()
        .mapNotNull { Cookie.parse(server, it) }
        .associateByTo(LinkedHashMap()) { it.name }

    @Synchronized
    override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
        for (cookie in cookies) {
            // This is how a server deletes one.
            if (cookie.expiresAt <= System.currentTimeMillis()) this.cookies.remove(cookie.name)
            else this.cookies[cookie.name] = cookie
        }
        save()
    }

    @Synchronized
    override fun loadForRequest(url: HttpUrl): List<Cookie> {
        val now = System.currentTimeMillis()
        return cookies.values.filter { it.expiresAt > now && it.matches(url) }
    }

    @Synchronized
    fun clear() {
        cookies.clear()
        save()
    }

    @Synchronized
    fun isEmpty() = cookies.isEmpty()

    private fun save() = store.write(cookies.values.map(Cookie::toString))
}
